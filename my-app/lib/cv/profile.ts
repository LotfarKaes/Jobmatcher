import { SWEDISH_COUNTIES } from "@/lib/jobtech/counties";
import { SWEDISH_MUNICIPALITIES } from "@/lib/jobtech/municipalities";
import { keywordsFromCvText, labelizeKeyword } from "./keywords";
import { JOB_TYPE_TERMS, LANGUAGE_TERMS, SKILL_TERMS, TITLE_TERMS, findGroups, hasTerm } from "./terms";

const SKIP_CITIES = new Set(["berg", "ale"]);

export type CvProfile = {
  fileName: string;
  updatedAt: string;
  skills: string[];
  titles: string[];
  languages: string[];
  city: string | null;
  cityCode: string | null;
  regionCode: string | null;
  jobType: string | null;
  /** Short phrases for Platsbanken search (often from Groq). */
  searchQueries?: string[];
  parsedWith?: "dictionary" | "groq";
  groqModel?: string;
  parseWarning?: string;
};

export function buildCvProfile(text: string, fileName: string): CvProfile {
  const haystack = text.toLowerCase();
  let skills = findGroups(haystack, SKILL_TERMS, 12);
  let titles = findGroups(haystack, TITLE_TERMS, 3);
  if (skills.length === 0 && titles.length === 0) {
    const keywords = keywordsFromCvText(text, 8);
    if (keywords.length > 0) {
      skills = keywords.slice(0, 6).map(labelizeKeyword);
      titles = [keywords.slice(0, 2).map(labelizeKeyword).join(" ")];
    }
  }
  const languages = findGroups(haystack, LANGUAGE_TERMS, 4);
  const place = resolvePlace(text, null);
  const jobType = JOB_TYPE_TERMS.find((item) => item.terms.some((term) => hasTerm(haystack, term)))?.id ?? null;

  return {
    fileName,
    updatedAt: new Date().toISOString(),
    skills,
    titles,
    languages,
    city: place.city,
    cityCode: place.cityCode,
    regionCode: place.regionCode,
    jobType,
    parsedWith: "dictionary",
  };
}

/** Resolve municipality/region codes from CV text and an optional LLM city name. */
export function enrichPlace(text: string, cityHint: string | null) {
  return resolvePlace(text, cityHint);
}

function resolvePlace(
  text: string,
  cityHint: string | null,
): { city: string | null; cityCode: string | null; regionCode: string | null } {
  const haystack = `${text} ${cityHint ?? ""}`.toLowerCase();
  const fromText = findPlace(haystack);
  if (fromText) {
    return { city: fromText.city, cityCode: fromText.cityCode, regionCode: fromText.regionCode };
  }
  if (cityHint) return { city: cityHint, cityCode: null, regionCode: null };
  return { city: null, cityCode: null, regionCode: null };
}

function findPlace(text: string): { city: string; cityCode: string | null; regionCode: string } | null {
  const cities = SWEDISH_MUNICIPALITIES.filter(
    (city) => city.name.length >= 4 && !SKIP_CITIES.has(city.name.toLowerCase()) && hasTerm(text, city.name.toLowerCase()),
  ).sort((a, b) => countTerm(text, b.name.toLowerCase()) - countTerm(text, a.name.toLowerCase()));
  const city = cities[0];
  if (city) return { city: city.name, cityCode: city.code, regionCode: city.region };
  for (const county of SWEDISH_COUNTIES) {
    if (hasTerm(text, county.name.toLowerCase())) {
      return { city: county.name, cityCode: null, regionCode: county.code };
    }
  }
  return null;
}

function countTerm(text: string, term: string): number {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.match(new RegExp(`(^|[^a-z0-9åäö])${escaped}(?=$|[^a-z0-9åäö])`, "gi"))?.length ?? 0;
}

export function profileQuery(profile: CvProfile): string {
  const lead = profile.skills.slice(0, 3);
  if (lead.length > 0) return lead.join(" ");
  if (profile.titles[0]) return profile.titles[0];
  return "";
}

/** Prefer the extraction that yields more recognized profile fields. */
export function pickCvText(serverText: string, clientText: string): string {
  const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
  const server = normalize(serverText);
  const client = normalize(clientText);
  if (server.length < 40 && client.length >= 40) return client;
  if (client.length < 40 && server.length >= 40) return server;
  if (server.length < 40 && client.length < 40) return server.length >= client.length ? server : client;

  const serverScore = profileSignal(server);
  const clientScore = profileSignal(client);
  if (clientScore > serverScore) return client;
  if (serverScore > clientScore) return server;
  return client.length > server.length ? client : server;
}

function profileSignal(text: string): number {
  const haystack = text.toLowerCase();
  const skills = findGroups(haystack, SKILL_TERMS, 12).length;
  const titles = findGroups(haystack, TITLE_TERMS, 3).length;
  const languages = findGroups(haystack, LANGUAGE_TERMS, 4).length;
  const keywords = keywordsFromCvText(text, 6).length;
  return skills * 4 + titles * 5 + languages + keywords;
}

export function isCvProfile(value: unknown): value is CvProfile {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.fileName === "string" && Array.isArray(record.skills) && Array.isArray(record.titles);
}
