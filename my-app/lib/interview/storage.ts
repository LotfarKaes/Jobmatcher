import type { InterviewQuestion } from "@/lib/schemas/interview";

const STORAGE_KEY = "jobmatcher_interview_prep_v1";

export type StoredInterview = InterviewQuestion & {
  updatedAt: string;
  jobTitle: string;
  company: string;
};

type Store = Record<string, StoredInterview>;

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

export function loadStoredInterview(cardId: string): StoredInterview | null {
  const entry = readStore()[cardId];
  if (!entry || typeof entry.question1 !== "string") return null;
  return entry;
}

export function saveStoredInterview(
  cardId: string,
  data: InterviewQuestion,
  meta: { jobTitle: string; company: string },
): void {
  const store = readStore();
  store[cardId] = {
    ...data,
    updatedAt: new Date().toISOString(),
    jobTitle: meta.jobTitle,
    company: meta.company,
  };
  writeStore(store);
}

export function hasStoredInterview(cardId: string): boolean {
  return loadStoredInterview(cardId) !== null;
}