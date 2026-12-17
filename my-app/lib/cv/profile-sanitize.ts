import { SKILL_TERMS, TITLE_TERMS, hasTerm } from "./terms";
import type { CvProfile } from "./profile";
import type { GroqCvExtraction } from "./groq-profile";

const JUNK_TOKENS = new Set([
  "jobb",
  "job",
  "jobs",
  "tjänst",
  "tjanst",
  "ledig",
  "lediga",
  "fulltime",
  "full-time",
  "anställning",
  "anstallning",
  "position",
  "arbete",
  "arbetsgivare",
  "cv",
  "resume",
]);

const IT_TEXT_HINTS = [
  "react",
  "typescript",
  "javascript",
  "next.js",
  "nextjs",
  "node",
  "python",
  "java",
  "c#",
  ".net",
  "dotnet",
  "asp.net",
  "software",
  "developer",
  "engineer",
  "utvecklare",
  "programmer",
  "frontend",
  "backend",
  "fullstack",
  "full-stack",
  "sql",
  "docker",
  "kubernetes",
  "git",
  "junior",
];

const IT_SKILL_LABELS = new Set(SKILL_TERMS.map((group) => group.label.toLowerCase()));
const IT_TITLE_LABELS = new Set(TITLE_TERMS.map((group) => group.label.toLowerCase()));

export function cvTextLooksIt(text: string): boolean {
  const hay = text.toLowerCase();
  return IT_TEXT_HINTS.some((hint) => hasTerm(hay, hint));
}

export function groqExtractionLooksIt(extraction: GroqCvExtraction): boolean {
  const blob = [...extraction.titles, ...extraction.skills, ...extraction.searchQueries].join(" ").toLowerCase();
  return IT_TEXT_HINTS.some((hint) => blob.includes(hint.replace(".", ""))) || /\b(c#|dotnet|\.net)\b/i.test(blob);
}

type SanitizeOptions = { trustLlm?: boolean };

/** Drop junk; optionally require grounding in CV text (off when trusting Groq output). */
export function sanitizePhrases(
  phrases: string[],
  cvText: string,
  alwaysKeep: string[] = [],
  options: SanitizeOptions = {},
): string[] {
  const hay = cvText.toLowerCase();
  const keep = new Set(alwaysKeep.map((item) => item.toLowerCase()));
  const out: string[] = [];

  for (const raw of phrases) {
    const phrase = raw.replace(/\s+/g, " ").trim();
    if (!phrase || phrase.length < 2) continue;
    const key = phrase.toLowerCase();
    if (keep.has(key)) {
      pushUnique(out, phrase);
      continue;
    }
    if (isJunkPhrase(phrase)) continue;
    if (options.trustLlm || matchesItLabel(phrase) || isGroundedInText(phrase, hay)) {
      pushUnique(out, phrase);
    }
  }

  return out;
}

/** Remove obvious noise only — keep LLM skills/titles even if grounding is fuzzy. */
export function filterJunkPhrasesOnly(phrases: string[]): string[] {
  const out: string[] = [];
  for (const raw of phrases) {
    const phrase = raw.replace(/\s+/g, " ").trim();
    if (!phrase || isJunkPhrase(phrase)) continue;
    pushUnique(out, phrase);
  }
  return out;
}

export function mergeUniqueLists(primary: string[], secondary: string[], limit: number): string[] {
  const out: string[] = [];
  for (const item of [...primary, ...secondary]) {
    pushUnique(out, item);
    if (out.length >= limit) return out;
  }
  return out;
}

/** Platsbanken-oriented queries for IT CVs when Groq searchQueries are weak or wrong. */
export function buildItSearchQueries(text: string, titles: string[], skills: string[]): string[] {
  const hay = text.toLowerCase();
  const queries: string[] = [];

  if (hasTerm(hay, "junior")) {
    if (hasTerm(hay, ".net") || hasTerm(hay, "dotnet") || hasTerm(hay, "c#")) {
      queries.push("junior .NET utvecklare", "junior C# utvecklare");
    } else {
      queries.push("junior utvecklare", "junior developer");
    }
  }

  if (hasTerm(hay, ".net") || hasTerm(hay, "dotnet") || hasTerm(hay, "c#")) {
    pushUnique(queries, "C# utvecklare");
    pushUnique(queries, ".NET utvecklare");
    pushUnique(queries, "dotnet developer");
  }
  if (hasTerm(hay, "react")) pushUnique(queries, "React utvecklare");
  if (hasTerm(hay, "frontend")) pushUnique(queries, "frontend utvecklare");
  if (hasTerm(hay, "backend")) pushUnique(queries, "backend utvecklare");
  if (hasTerm(hay, "fullstack") || hasTerm(hay, "full-stack")) pushUnique(queries, "fullstack utvecklare");

  for (const title of titles.slice(0, 2)) pushUnique(queries, title);
  for (const skill of skills.slice(0, 3)) {
    if (IT_SKILL_LABELS.has(skill.toLowerCase())) pushUnique(queries, `${skill} utvecklare`);
    else pushUnique(queries, skill);
  }

  if (queries.length === 0) {
    pushUnique(queries, titles[0] ?? "utvecklare");
    pushUnique(queries, skills[0] ?? "systemutvecklare");
  }

  return queries.slice(0, 6);
}

export function finalizeSearchQueries(profile: Pick<CvProfile, "titles" | "skills" | "searchQueries">, cvText: string): string[] {
  const cleaned = sanitizePhrases(profile.searchQueries ?? [], cvText, [...profile.skills, ...profile.titles], {
    trustLlm: true,
  });
  if (cvTextLooksIt(cvText)) {
    const itQueries = buildItSearchQueries(cvText, profile.titles, profile.skills);
    return mergeUniqueLists(itQueries, cleaned, 6);
  }
  if (cleaned.length > 0) return cleaned.slice(0, 6);
  return mergeUniqueLists(
    [...profile.titles.slice(0, 1), ...profile.skills.slice(0, 3)],
    [],
    6,
  );
}

function isJunkPhrase(phrase: string): boolean {
  const lower = phrase.toLowerCase();
  const tokens = lower.split(/[^a-z0-9åäö+#]+/).filter(Boolean);
  if (tokens.length === 0) return true;
  if (tokens.length === 1 && JUNK_TOKENS.has(tokens[0]!)) return true;
  if (tokens.every((token) => JUNK_TOKENS.has(token))) return true;
  if (/\bjobb\s*$/i.test(lower) && tokens.length <= 3 && !tokens.some((t) => IT_TEXT_HINTS.includes(t))) return true;
  return false;
}

function isGroundedInText(phrase: string, haystack: string): boolean {
  const tokens = phrase
    .toLowerCase()
    .split(/[^a-z0-9åäö+#]+/)
    .filter((token) => token.length > 2 && !JUNK_TOKENS.has(token));
  if (tokens.length === 0) return false;
  return tokens.some((token) => haystack.includes(token) || hasTerm(haystack, token));
}

function matchesItLabel(phrase: string): boolean {
  const lower = phrase.toLowerCase();
  return (
    [...IT_SKILL_LABELS].some((label) => lower.includes(label)) ||
    [...IT_TITLE_LABELS].some((label) => lower.includes(label))
  );
}

function pushUnique(list: string[], value: string) {
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed) return;
  const key = trimmed.toLowerCase();
  if (list.some((item) => item.toLowerCase() === key)) return;
  list.push(trimmed);
}