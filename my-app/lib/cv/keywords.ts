const STOP_WORDS = new Set([
  "with",
  "from",
  "that",
  "this",
  "your",
  "have",
  "has",
  "been",
  "were",
  "will",
  "their",
  "about",
  "into",
  "than",
  "then",
  "them",
  "they",
  "what",
  "when",
  "where",
  "which",
  "while",
  "would",
  "years",
  "year",
  "work",
  "worked",
  "working",
  "experience",
  "skills",
  "skill",
  "resume",
  "curriculum",
  "email",
  "phone",
  "mobile",
  "address",
  "profile",
  "summary",
  "education",
  "reference",
  "references",
  "språk",
  "language",
  "languages",
  "och",
  "att",
  "det",
  "som",
  "för",
  "med",
  "har",
  "den",
  "ett",
  "inte",
  "jag",
  "min",
  "till",
  "från",
  "eller",
  "vara",
  "kan",
  "år",
  "årig",
  "svenska",
  "engelska",
  "english",
  "swedish",
  "jobb",
  "job",
  "jobs",
  "tjänst",
  "tjanst",
  "ledig",
  "lediga",
  "fulltime",
  "anställning",
  "anstallning",
  "designer",
  "grafisk",
  "digital",
  "media",
  "foto",
  "redigering",
]);

const MINIMAL_STOP = new Set(["och", "att", "det", "som", "för", "med", "har", "den", "ett", "inte", "jag", "min", "till"]);

/** Frequent meaningful words from CV text when dictionary skills/titles do not match. */
export function keywordsFromCvText(text: string, limit = 6): string[] {
  const strict = rankKeywords(text, STOP_WORDS, limit);
  if (strict.length > 0) return strict;
  return rankKeywords(text, MINIMAL_STOP, limit);
}

function rankKeywords(text: string, skip: Set<string>, limit: number): string[] {
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-zåäö][a-zåäö0-9+.#]{2,}/g) ?? []) {
    if (skip.has(raw)) continue;
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([word]) => word);
}

export function labelizeKeyword(word: string): string {
  if (!word) return word;
  return word.charAt(0).toUpperCase() + word.slice(1);
}