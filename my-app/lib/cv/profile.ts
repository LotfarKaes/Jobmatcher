import { SWEDISH_COUNTIES } from "@/lib/jobtech/counties";
import { SWEDISH_MUNICIPALITIES } from "@/lib/jobtech/municipalities";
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
};

export function buildCvProfile(text: string, fileName: string): CvProfile {
  const haystack = text.toLowerCase();
  const skills = findGroups(haystack, SKILL_TERMS, 12);
  const titles = findGroups(haystack, TITLE_TERMS, 3);
  const languages = findGroups(haystack, LANGUAGE_TERMS, 4);
  const place = findPlace(haystack);
  const jobType = JOB_TYPE_TERMS.find((item) => item.terms.some((term) => hasTerm(haystack, term)))?.id ?? null;

  return {
    fileName,
    updatedAt: new Date().toISOString(),
    skills,
    titles,
    languages,
    city: place?.city ?? null,
    cityCode: place?.cityCode ?? null,
    regionCode: place?.regionCode ?? null,
    jobType,
  };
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

export function isCvProfile(value: unknown): value is CvProfile {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.fileName === "string" && Array.isArray(record.skills) && Array.isArray(record.titles);
}
