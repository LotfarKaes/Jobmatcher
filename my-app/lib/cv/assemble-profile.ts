import { expandCanonicalSkills } from "./canonical-skills";
import { extractCvProfileWithGroq } from "./groq-profile";
import { isGroqConfigured } from "./groq-config";
import { normalizeCvTextForParsing } from "./normalize-cv-text";
import { buildCvProfile, enrichPlace, type CvProfile } from "./profile";
import {
  buildItSearchQueries,
  cvTextLooksIt,
  filterJunkPhrasesOnly,
  finalizeSearchQueries,
  mergeUniqueLists,
  sanitizePhrases,
} from "./profile-sanitize";

export type AssembleResult = {
  profile: CvProfile;
  groqError: string | null;
};

/** Dictionary baseline + Groq structuring when API key is set. */
export async function assembleCvProfile(text: string, fileName: string): Promise<AssembleResult> {
  const normalized = normalizeCvTextForParsing(text);
  const baseline = buildCvProfile(normalized, fileName);

  if (!isGroqConfigured()) {
    const searchQueries = finalizeSearchQueries(
      { titles: baseline.titles, skills: baseline.skills, searchQueries: [] },
      normalized,
    );
    return { profile: { ...baseline, searchQueries }, groqError: null };
  }

  const { extraction: groq, model, error } = await extractCvProfileWithGroq(normalized);
  if (!groq) {
    const weak =
      baseline.skills.length === 1 &&
      baseline.titles.length === 0 &&
      baseline.skills[0]?.toLowerCase() === "sql";
    const skills = weak ? [] : baseline.skills;
    const fallback: CvProfile = {
      ...baseline,
      skills,
      searchQueries: finalizeSearchQueries({ titles: baseline.titles, skills, searchQueries: [] }, normalized),
      parseWarning: error ?? undefined,
    };
    return { profile: fallback, groqError: error };
  }

  const groqSkills = expandCanonicalSkills(
    mergeUniqueLists(filterJunkPhrasesOnly(groq.skills), filterJunkPhrasesOnly(groq.searchQueries), 16),
    12,
  );
  const groqTitles = filterJunkPhrasesOnly(groq.titles);
  const groqQueries = filterJunkPhrasesOnly(groq.searchQueries);

  let titles = mergeUniqueLists(groqTitles, baseline.titles, 4);
  let skills = mergeUniqueLists(groqSkills, baseline.skills, 14);

  if (titles.length === 0 && groqQueries.length > 0) {
    titles = [groqQueries[0]!];
  }
  if (skills.length === 0 && titles.length > 0) {
    skills = expandCanonicalSkills(titles, 8);
  }

  titles = sanitizePhrases(titles, normalized, baseline.titles, { trustLlm: true });
  skills = sanitizePhrases(skills, normalized, [...baseline.skills, ...groqSkills], { trustLlm: true });

  const city = groq.city ?? baseline.city;
  const place = enrichPlace(normalized, city);
  const languages = groq.languages.length > 0 ? groq.languages : baseline.languages;

  let searchQueries = mergeUniqueLists(groqQueries, groqTitles, 8);
  searchQueries = filterJunkPhrasesOnly(searchQueries);
  if (cvTextLooksIt(normalized)) {
    searchQueries = mergeUniqueLists(buildItSearchQueries(normalized, titles, skills), searchQueries, 6);
  }
  searchQueries = finalizeSearchQueries({ titles, skills, searchQueries }, normalized);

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
      searchQueries,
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