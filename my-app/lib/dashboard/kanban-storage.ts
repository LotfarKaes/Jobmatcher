import {
  KANBAN_CARDS,
  type KanbanBadge,
  type KanbanCardData,
  type KanbanStageId,
} from "./kanban-content";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import type { JobAd } from "@/lib/jobtech/ads";

export const KANBAN_SAVE_SOURCE_JOB_SEARCH = "Job search";
export const KANBAN_SAVE_SOURCE_AI_MATCH = "AI match";

export type KanbanBoardState = Record<KanbanStageId, KanbanCardData[]>;

const STORAGE_KEY = "jobmatcher_kanban_board_v1";

const TECH_KEYWORDS = [
  "react",
  "typescript",
  "javascript",
  "frontend",
  "front-end",
  "fullstack",
  "full-stack",
  "next",
  "node",
  "python",
  "developer",
  "utvecklare",
  "engineer",
  "ingenjör",
  "designer",
  "ux",
  "ui",
  "product",
  "data",
  "ai",
  "cloud",
  "devops",
  "software",
  "mjukvara",
];

const LOCAL_HUBS = ["malmö", "malmo", "lund", "helsingborg", "skåne", "remote", "distans"];

function hashAdSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function calculateSmartMatchScore(ad: JobAd): {
  matchPercent: number;
  isLocalMatch: boolean;
  matchedKeywordsCount: number;
} {
  const haystack = `${ad.headline ?? ""} ${ad.occupation ?? ""}`.toLowerCase();
  const cityText = `${ad.city ?? ""} ${ad.headline ?? ""}`.toLowerCase();

  let matchedKeywordsCount = 0;
  for (const kw of TECH_KEYWORDS) {
    if (haystack.includes(kw)) {
      matchedKeywordsCount += 1;
    }
  }

  const isLocalMatch = LOCAL_HUBS.some((hub) => cityText.includes(hub));

  const baseScore = 72 + (hashAdSeed(ad.id || ad.headline) % 8); // 72..79
  const keywordBonus = Math.min(14, matchedKeywordsCount * 4);
  const localBonus = isLocalMatch ? 5 : 0;
  const salaryBonus = ad.salary ? 2 : 0;

  const matchPercent = Math.min(98, Math.max(72, baseScore + keywordBonus + localBonus + salaryBonus));

  return {
    matchPercent,
    isLocalMatch,
    matchedKeywordsCount,
  };
}

export function getDefaultBoard(): KanbanBoardState {
  return {
    saved: [...KANBAN_CARDS.saved],
    applied: [...KANBAN_CARDS.applied],
    interview: [...KANBAN_CARDS.interview],
    offer: [...KANBAN_CARDS.offer],
    rejected: [...KANBAN_CARDS.rejected],
  };
}

export function loadKanbanBoard(): KanbanBoardState {
  if (typeof window === "undefined") {
    return getDefaultBoard();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultBoard();
    }
    const parsed = JSON.parse(raw) as Partial<KanbanBoardState>;
    return {
      saved: Array.isArray(parsed.saved) ? parsed.saved : [...KANBAN_CARDS.saved],
      applied: Array.isArray(parsed.applied) ? parsed.applied : [...KANBAN_CARDS.applied],
      interview: Array.isArray(parsed.interview) ? parsed.interview : [...KANBAN_CARDS.interview],
      offer: Array.isArray(parsed.offer) ? parsed.offer : [...KANBAN_CARDS.offer],
      rejected: Array.isArray(parsed.rejected) ? parsed.rejected : [...KANBAN_CARDS.rejected],
    };
  } catch {
    return getDefaultBoard();
  }
}

export function saveKanbanBoard(board: KanbanBoardState): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
    window.dispatchEvent(new Event("kanban-storage-updated"));
  } catch {
    // Ignore storage quota errors
  }
}

export function isAdSavedInKanban(board: KanbanBoardState, adId: string): boolean {
  const targetId = `platsbanken-${adId}`;
  return Object.values(board).some((cards) =>
    cards.some((card) => card.id === targetId),
  );
}

export function addJobAdToKanban(
  ad: JobAd,
  savedSource: string = KANBAN_SAVE_SOURCE_JOB_SEARCH,
): KanbanBoardState {
  const board = loadKanbanBoard();
  if (isAdSavedInKanban(board, ad.id)) {
    return board;
  }

  const { matchPercent, isLocalMatch } = calculateSmartMatchScore(ad);
  const details = [ad.city, ad.salary, ad.occupation].filter(Boolean).join(" · ");

  const badges: KanbanBadge[] = [
    { label: savedSource, tone: "brand" },
    { label: "Platsbanken", tone: "muted" },
  ];
  if (matchPercent >= 85) {
    badges.unshift({ label: "High match", tone: "accent" });
  } else if (isLocalMatch) {
    badges.push({ label: "Local / Remote", tone: "accent" });
  }

  const newCard: KanbanCardData = {
    id: `platsbanken-${ad.id}`,
    company: (ad.employerName || "EMPLOYER").toUpperCase(),
    title: ad.headline,
    matchPercent,
    description: details || undefined,
    badges,
    savedSource,
    footer: `Saved from ${savedSource}`,
    actionLink: ad.url ?? undefined,
  };

  const nextBoard: KanbanBoardState = {
    ...board,
    saved: [newCard, ...board.saved],
  };

  saveKanbanBoard(nextBoard);
  return nextBoard;
}

export function isJobMatchSavedInKanban(board: KanbanBoardState, jobId: string): boolean {
  if (!jobId || jobId.startsWith("match-")) return false;
  return isAdSavedInKanban(board, jobId);
}

/** Save a live AI-match row to the Kanban Saved column (and My CV list). */
export function addJobMatchToKanban(
  match: DashboardJobMatch,
  savedSource: string = KANBAN_SAVE_SOURCE_AI_MATCH,
): KanbanBoardState {
  const jobId = match.job.jobId.trim();
  if (!jobId || jobId.startsWith("match-")) {
    return loadKanbanBoard();
  }

  const board = loadKanbanBoard();
  if (isAdSavedInKanban(board, jobId)) {
    return board;
  }

  const badges: KanbanBadge[] = [{ label: savedSource, tone: "brand" }];
  if (match.fit.percent >= 85) {
    badges.unshift({ label: "High match", tone: "accent" });
  }

  const description = [match.job.location, match.job.salary, match.fit.headline]
    .filter(Boolean)
    .join(" · ");

  const newCard: KanbanCardData = {
    id: `platsbanken-${jobId}`,
    company: match.job.company,
    title: match.job.title,
    matchPercent: match.fit.percent,
    description: description || match.fit.summary,
    badges,
    savedSource,
    footer: `Saved from ${savedSource}`,
    actionLink: match.job.url ?? undefined,
  };

  const nextBoard: KanbanBoardState = {
    ...board,
    saved: [newCard, ...board.saved],
  };

  saveKanbanBoard(nextBoard);
  return nextBoard;
}
