import { extractCvProfileWithGroq } from "./groq-profile";
import { isGroqConfigured } from "./groq-config";
import { buildCvProfile, enrichPlace, type CvProfile } from "./profile";

export type AssembleResult = {
  profile: CvProfile;
  groqError: string | null;
};

/** Dictionary baseline + Groq structuring when API key is set. */
export async function assembleCvProfile(text: string, fileName: string): Promise<AssembleResult> {
  const baseline = buildCvProfile(text, fileName);
  if (!isGroqConfigured()) {
    return { profile: baseline, groqError: null };
  }

  const { extraction: groq, model, error } = await extractCvProfileWithGroq(text);
  if (!groq) {
    const weak =
      baseline.skills.length === 1 &&
      baseline.titles.length === 0 &&
      baseline.skills[0]?.toLowerCase() === "sql";
    const fallback = weak ? { ...baseline, skills: [], parseWarning: error ?? undefined } : baseline;
    return { profile: fallback, groqError: error };
  }

  const city = groq.city ?? baseline.city;
  const place = enrichPlace(text, city);

  let skills = groq.skills;
  let titles = groq.titles;
  if (skills.length === 0 && groq.searchQueries.length > 0) {
    skills = groq.searchQueries.slice(0, 6);
  }
  if (titles.length === 0 && groq.searchQueries.length > 0) {
    titles = [groq.searchQueries[0]];
  }
  if (skills.length === 0 && titles.length > 0) {
    skills = titles.slice(0, 3);
  }

  const languages = groq.languages.length > 0 ? groq.languages : baseline.languages;
  const searchQueries =
    groq.searchQueries.length > 0
      ? groq.searchQueries
      : [...titles.slice(0, 1), ...skills.slice(0, 3)].filter(Boolean);

  return {
    profile: {
      fileName,
      updatedAt: new Date().toISOString(),
      skills,
      titles,
      languages,
      city: place.city,
      cityCode: place.cityCode,
      regionCode: place.regionCode,
      jobType: groq.jobType ?? baseline.jobType,
      searchQueries: searchQueries.slice(0, 6),
      parsedWith: "groq",
      groqModel: model ?? undefined,
    },
    groqError: null,
  };
}

export function profileCanMatch(profile: CvProfile): boolean {
  return (
    profile.skills.length > 0 ||
    profile.titles.length > 0 ||
    (profile.searchQueries?.length ?? 0) > 0
  );
}