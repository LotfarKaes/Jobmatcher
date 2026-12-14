import type { KanbanCardData, KanbanStageId } from "./kanban-content";
import type { KanbanBoardState } from "./kanban-storage";

export type PipelineStatView = {
  id: "pipeline" | "match" | "funnel";
  eyebrow: string;
  label: string;
  value: string;
  valueSuffix?: string;
  highlight?: boolean;
};

const ACTIVE_STAGES: KanbanStageId[] = ["saved", "applied", "interview", "offer"];

function allCards(board: KanbanBoardState): KanbanCardData[] {
  return [
    ...board.saved,
    ...board.applied,
    ...board.interview,
    ...board.offer,
    ...board.rejected,
  ];
}

function averageMatch(cards: KanbanCardData[]): number {
  const scored = cards.filter((c) => typeof c.matchPercent === "number");
  if (scored.length === 0) return 0;
  return Math.round(scored.reduce((sum, c) => sum + (c.matchPercent ?? 0), 0) / scored.length);
}

/** Top stat cards on `/dashboard/kanban` — derived from the live board in localStorage. */
export function pipelineStatsFromBoard(board: KanbanBoardState): PipelineStatView[] {
  const cards = allCards(board);
  const active = ACTIVE_STAGES.reduce((n, stage) => n + board[stage].length, 0);
  const avg = averageMatch(cards);
  const interviews = board.interview;

  return [
    {
      id: "pipeline",
      eyebrow: "Pipeline volume",
      label: "Active pipeline",
      value: String(active),
    },
    {
      id: "match",
      eyebrow: "Match relevance",
      label: "Average match score",
      value: String(avg),
      valueSuffix: "/100",
      highlight: true,
    },
    {
      id: "funnel",
      eyebrow: "Funnel conversion",
      label: "Interviews booked",
      value: String(interviews.length),
    },
  ];
}