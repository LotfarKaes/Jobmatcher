import Groq from "groq-sdk";
import { GROQ_CV_MODEL_FALLBACKS, GROQ_CV_TEXT_LIMITS, groqApiKey } from "./groq-config";

export type GroqCvExtraction = {
  titles: string[];
  skills: string[];
  languages: string[];
  city: string | null;
  jobType: string | null;
  searchQueries: string[];
};

export type GroqCvResult = {
  extraction: GroqCvExtraction | null;
  model: string | null;
  error: string | null;
};

const PROMPT = `Extract structured job-search data from this CV for Platsbanken (Sweden).
Return JSON only: {"titles":[],"skills":[],"languages":[],"city":null,"jobType":null,"searchQueries":[]}
Infer standard technology names from the CV (e.g. DOT Net → .NET, React.js → React, HTML/CSS → HTML and CSS).
titles: roles held or sought. skills: tools and technologies. searchQueries: 3-6 short job-search phrases.
Use only information supported by the CV text.

CV:
`;

let lastGroqError: string | null = null;

export function getLastGroqError(): string | null {
  return lastGroqError;
}

export async function extractCvProfileWithGroq(cvText: string): Promise<GroqCvResult> {
  lastGroqError = null;
  const apiKey = groqApiKey();
  if (!apiKey) {
    return { extraction: null, model: null, error: "GROQ_API_KEY is not set" };
  }

  if (compressCvTextForGroq(cvText, GROQ_CV_TEXT_LIMITS[0]).length < 30) {
    return { extraction: null, model: null, error: "CV text too short for Groq" };
  }

  const groq = new Groq({ apiKey });
  const errors: string[] = [];

  for (const model of GROQ_CV_MODEL_FALLBACKS) {
    for (const limit of GROQ_CV_TEXT_LIMITS) {
      const trimmed = compressCvTextForGroq(cvText, limit);
      if (trimmed.length < 30) continue;

      try {
        const completion = await groq.chat.completions.create({
          model,
          temperature: 0.15,
          max_tokens: 700,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "user",
              content: `${PROMPT}${trimmed}`,
            },
          ],
        });

        const raw = completion.choices[0]?.message?.content?.trim();
        if (!raw) {
          errors.push(`${model}@${limit}: empty response`);
          continue;
        }
        const extraction = parseGroqJson(raw);
        if (!extraction || !hasSignals(extraction)) {
          errors.push(`${model}@${limit}: JSON missing job signals`);
          continue;
        }
        return { extraction, model, error: null };
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : "Groq request failed";
        errors.push(`${model}@${limit}: ${message}`);
        if (isRequestTooLarge(message) && limit === GROQ_CV_TEXT_LIMITS[0]) {
          continue;
        }
      }
    }
  }

  lastGroqError = errors.slice(0, 4).join(" | ");
  return { extraction: null, model: null, error: lastGroqError };
}

export function compressCvTextForGroq(text: string, maxChars: number): string {
  const words = text
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((word) => word.length > 0 && word.length <= 40 && /[a-zA-ZåäöÅÄÖ]/.test(word));
  let out = "";
  for (const word of words) {
    if (out.length + word.length + 1 > maxChars) break;
    out += (out ? " " : "") + word;
  }
  return out || text.replace(/\s+/g, " ").trim().slice(0, maxChars);
}

function isRequestTooLarge(message: string): boolean {
  return /too large|rate_limit|413|TPM|tokens per minute/i.test(message);
}

function hasSignals(data: GroqCvExtraction): boolean {
  return data.titles.length > 0 || data.skills.length > 0 || data.searchQueries.length > 0;
}

function parseGroqJson(raw: string): GroqCvExtraction | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const record = data as Record<string, unknown>;
    return {
      titles: stringList(record.titles, 3),
      skills: stringList(record.skills, 12),
      languages: stringList(record.languages, 6),
      city: typeof record.city === "string" && record.city.trim() ? record.city.trim().slice(0, 80) : null,
      jobType: normalizeJobType(record.jobType),
      searchQueries: stringList(record.searchQueries, 6),
    };
  } catch {
    return null;
  }
}

function stringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  const items: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const clean = entry.replace(/\s+/g, " ").trim();
    if (clean.length < 2) continue;
    const lower = clean.toLowerCase();
    if (/^(jobb|tjänst|tjanst|ledig|fulltime|full-time)$/.test(lower)) continue;
    if (/\bjobb\s*$/i.test(clean) && clean.split(/\s+/).length <= 3) continue;
    items.push(clean.slice(0, 120));
    if (items.length >= limit) break;
  }
  return items;
}

function normalizeJobType(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim().toLowerCase().replace(/\s+/g, "-");
  const allowed = new Set(["full-time", "part-time", "summer", "regular", "fixed-term", "on-call"]);
  return allowed.has(id) ? id : null;
}