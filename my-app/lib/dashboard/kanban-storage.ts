import {
  KANBAN_CARDS,
  type KanbanCardData,
  type KanbanStageId,
} from "./kanban-content";
import type { JobAd } from "@/lib/jobtech/ads";

export type KanbanBoardState = Record<KanbanStageId, KanbanCardData[]>;

const STORAGE_KEY = "jobmatcher_kanban_board_v1";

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

export function addJobAdToKanban(ad: JobAd): KanbanBoardState {
  const board = loadKanbanBoard();
  if (isAdSavedInKanban(board, ad.id)) {
    return board;
  }

  const details = [ad.city, ad.salary, ad.occupation].filter(Boolean).join(" · ");

  const newCard: KanbanCardData = {
    id: `platsbanken-${ad.id}`,
    company: (ad.employerName || "EMPLOYER").toUpperCase(),
    title: ad.headline,
    matchPercent: 88,
    description: details || undefined,
    badges: [{ label: "Platsbanken", tone: "brand" }],
    footer: ad.posted ? `Posted ${ad.posted}` : "Saved from Job Search",
  };

  const nextBoard: KanbanBoardState = {
    ...board,
    saved: [newCard, ...board.saved],
  };

  saveKanbanBoard(nextBoard);
  return nextBoard;
}
