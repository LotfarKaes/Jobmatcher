import type { DashboardJobMatch } from "@/lib/dashboard/content";

const STORAGE_KEY = "jobmatcher_cover_letters_v1";

type CoverLetterEntry = {
  letter: string;
  updatedAt: string;
  jobTitle: string;
  company: string;
};

type Store = Record<string, CoverLetterEntry>;

export function coverLetterKeyForMatch(match: DashboardJobMatch): string {
  const jobId = match.job.jobId?.trim();
  if (jobId && !jobId.startsWith("match-")) return `job-${jobId}`;
  return `match-${match.id}`;
}

function readStore(): Store {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    return parsed as Store;
  } catch {
    return {};
  }
}

function writeStore(store: Store): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function loadStoredCoverLetter(key: string): CoverLetterEntry | null {
  const entry = readStore()[key];
  if (!entry || typeof entry.letter !== "string" || entry.letter.length < 20) return null;
  return entry;
}

export function saveStoredCoverLetter(
  key: string,
  letter: string,
  meta: { jobTitle: string; company: string },
): void {
  const store = readStore();
  store[key] = {
    letter,
    updatedAt: new Date().toISOString(),
    jobTitle: meta.jobTitle,
    company: meta.company,
  };
  writeStore(store);
}

export function hasStoredCoverLetter(key: string): boolean {
  return loadStoredCoverLetter(key) !== null;
}