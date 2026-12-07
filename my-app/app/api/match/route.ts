import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { mapJobTechHit, type JobAd } from "@/lib/jobtech/ads";

const JOBTECH_SEARCH = "https://jobsearch.api.jobtechdev.se/search";

const STOP_WORDS = new Set([
  "with", "from", "that", "this", "your", "have", "has", "been", "were", "will", "their", "about",
  "into", "than", "then", "them", "they", "what", "when", "where", "which", "while", "would",
  "years", "year", "work", "worked", "working", "experience", "skills", "skill", "resume", "curriculum",
  "och", "att", "det", "som", "för", "med", "har", "den", "ett", "inte", "för", "jag", "min", "till",
]);

type RankedAd = {
  ad: JobAd;
  snippet: string;
};

type FitCopy = {
  percent: number;
  fitBadge: string;
  headline: string;
  summary: string;
};

export async function POST(request: Request) {
  let body: { name?: unknown; text?: unknown; mimeType?: unknown; dataBase64?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim().slice(0, 12_000) : "";
  const dataBase64 = typeof body.dataBase64 === "string" ? body.dataBase64.slice(0, 4_000_000) : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType : "application/pdf";
  if (!text && !dataBase64) {
    return NextResponse.json(
      { error: "Could not read that CV. Use a text-based PDF or a Word file." },
      { status: 422 },
    );
  }

  const keywords = keywordsFrom(text);
  let ranked: RankedAd[];
  try {
    ranked = await liveAds(keywords);
  } catch {
    return NextResponse.json({ error: "Job ads are unavailable right now." }, { status: 502 });
  }

  if (ranked.length === 0) {
    return NextResponse.json({ matches: [] });
  }

  const copies = await fitCopies(text, dataBase64, mimeType, ranked);
  const matches = ranked.slice(0, 4).map((item) => toMatch(item, copies.get(item.ad.id)));
  return NextResponse.json({ matches });
}

function keywordsFrom(text: string): string[] {
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-zåäö][a-zåäö0-9+]{3,}/g) ?? []) {
    if (STOP_WORDS.has(raw)) continue;
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 6)
    .map(([word]) => word);
}

async function liveAds(keywords: string[]): Promise<RankedAd[]> {
  const query = keywords.slice(0, 4).join(" ");
  const hits = await searchHits(query);
  const usable = hits.length > 0 ? hits : await searchHits("");
  return usable
    .map((hit) => {
      const ad = mapJobTechHit(hit);
      if (!ad || !isRecord(hit)) return null;
      const description = isRecord(hit.description) ? readString(hit.description.text) : "";
      const snippet = description.replace(/\s+/g, " ").slice(0, 360);
      return { ad, snippet };
    })
    .filter((item): item is RankedAd => item !== null)
    .slice(0, 8);
}

async function searchHits(query: string): Promise<unknown[]> {
  const url = new URL(JOBTECH_SEARCH);
  if (query) url.searchParams.set("q", query);
  url.searchParams.set("limit", "8");
  const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!response.ok) throw new Error("JobTech search failed");
  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.hits)) return [];
  return data.hits;
}

async function fitCopies(
  text: string,
  dataBase64: string,
  mimeType: string,
  ranked: RankedAd[],
): Promise<Map<string, FitCopy>> {
  const fallback = new Map(ranked.map((item) => [item.ad.id, keywordFit(text, item)]));
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallback;

  const catalog = ranked
    .map(
      (item, index) =>
        `${index + 1}. id=${item.ad.id} | ${item.ad.headline} | ${item.ad.employerName} | ${item.ad.city} | ${item.ad.occupation} | ${item.snippet}`,
    )
    .join("\n");

  const instruction = [
    "You match a CV to live Swedish job ads.",
    "Return only a JSON array. Each item must use an id from the list.",
    'Shape: {"id":"","percent":0,"fitBadge":"","headline":"","summary":""}',
    "percent is 0-100. headline is under 8 words. summary is one sentence about why the CV fits that ad.",
    "Do not invent jobs.",
    "",
    text ? `CV text:\n${text.slice(0, 6000)}` : "The CV is attached as a file.",
    "",
    `Jobs:\n${catalog}`,
  ].join("\n");

  try {
    const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({ model: "gemini-2.0-flash" });
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (dataBase64) parts.push({ inlineData: { mimeType, data: dataBase64 } });
    parts.push({ text: instruction });
    const result = await model.generateContent(parts);
    const parsed = parseCopies(result.response.text());
    if (parsed.size === 0) return fallback;
    for (const [id, copy] of fallback) {
      if (!parsed.has(id)) parsed.set(id, copy);
    }
    return parsed;
  } catch {
    return fallback;
  }
}

function keywordFit(text: string, item: RankedAd): FitCopy {
  const words = new Set(keywordsFrom(text));
  const haystack = `${item.ad.headline} ${item.ad.occupation} ${item.snippet}`.toLowerCase();
  let hits = 0;
  for (const word of words) {
    if (haystack.includes(word)) hits += 1;
  }
  const percent = words.size === 0 ? 62 : Math.max(48, Math.min(96, Math.round(50 + (hits / words.size) * 46)));
  return {
    percent,
    fitBadge: percent >= 80 ? "Strong fit" : percent >= 65 ? "Good fit" : "Possible fit",
    headline: percent >= 80 ? "Close match to your CV" : "Relevant live opening",
    summary: `${item.ad.occupation} in ${item.ad.city}. Ranked from the words in your CV against this live ad.`,
  };
}

function parseCopies(raw: string): Map<string, FitCopy> {
  const copies = new Map<string, FitCopy>();
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start < 0 || end <= start) return copies;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return copies;
  }
  if (!Array.isArray(parsed)) return copies;
  for (const item of parsed) {
    if (!isRecord(item) || typeof item.id !== "string") continue;
    const percent = typeof item.percent === "number" ? Math.max(0, Math.min(100, Math.round(item.percent))) : 60;
    copies.set(item.id, {
      percent,
      fitBadge: readString(item.fitBadge) || (percent >= 80 ? "Strong fit" : "Possible fit"),
      headline: readString(item.headline) || "Match from your CV",
      summary: readString(item.summary) || "Compared with the resume you uploaded.",
    });
  }
  return copies;
}

function toMatch(item: RankedAd, copy: FitCopy | undefined) {
  const fit = copy ?? keywordFit("", item);
  const company = item.ad.employerName || "Employer";
  const letters = company
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
  return {
    id: item.ad.id,
    tabLabel: company,
    job: {
      company: company.toUpperCase(),
      unit: item.ad.occupation,
      title: item.ad.headline,
      logoText: letters || "CV",
      location: item.ad.city,
      salary: item.ad.salary || "Salary not listed",
      indexedAgo: item.ad.posted || "Live on Platsbanken",
      tags: [item.ad.occupation, "Live match"].filter((tag) => tag.length > 0),
      primaryTag: item.ad.occupation,
      jobId: item.ad.id,
    },
    fit: {
      percent: fit.percent,
      ringLabel: "CV fit",
      fitBadge: fit.fitBadge,
      headline: fit.headline,
      summary: fit.summary,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
