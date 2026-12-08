"use client";

import { useMemo } from "react";
import type { KanbanCardData, KanbanStageId } from "@/lib/dashboard/kanban-content";

type MatchVelocityPanelProps = {
  board: Record<KanbanStageId, KanbanCardData[]>;
};

export function MatchVelocityPanel({ board }: MatchVelocityPanelProps) {
  const stats = useMemo(() => {
    const allCards = [
      ...board.saved,
      ...board.applied,
      ...board.interview,
      ...board.offer,
      ...board.rejected,
    ];
    const total = allCards.length;
    const avgMatch =
      total > 0
        ? Math.round(
            allCards.reduce((sum, c) => sum + (c.matchPercent ?? 0), 0) / total,
          )
        : 0;

    const submitted =
      board.applied.length +
      board.interview.length +
      board.offer.length +
      board.rejected.length;
    const advanced = board.interview.length + board.offer.length;
    const interviewRate =
      submitted > 0 ? Math.round((advanced / submitted) * 100) : 0;

    const highMatchCount = allCards.filter((c) => (c.matchPercent ?? 0) >= 85).length;

    return { total, avgMatch, interviewRate, highMatchCount };
  }, [board]);

  const segments: { label: string; count: number; color: string }[] = [
    { label: "Saved", count: board.saved.length, color: "bg-sky-400" },
    { label: "Applied", count: board.applied.length, color: "bg-indigo-400" },
    { label: "Interview", count: board.interview.length, color: "bg-accent" },
    { label: "Offer", count: board.offer.length, color: "bg-emerald-400" },
    { label: "Rejected", count: board.rejected.length, color: "bg-rose-400/80" },
  ];

  return (
    <div className="glass-panel mt-4 rounded-2xl border border-accent/25 bg-midnight/90 p-4 shadow-lg">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-white/55">
            Average AI Match
          </p>
          <p className="mt-1 text-2xl font-bold text-accent">{stats.avgMatch}%</p>
          <p className="mt-0.5 text-xs text-white/50">
            {stats.highMatchCount} high-tier roles (85%+)
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-white/55">
            Interview Conversion
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-400">
            {stats.interviewRate}%
          </p>
          <p className="mt-0.5 text-xs text-white/50">
            Applied → Interview / Offer
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-white/55">
            Active Pipeline
          </p>
          <p className="mt-1 text-2xl font-bold text-white">{stats.total} roles</p>
          <p className="mt-0.5 text-xs text-white/50">
            {board.interview.length} interviews · {board.offer.length} offers
          </p>
        </div>
      </div>

      {stats.total > 0 ? (
        <div className="mt-4">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            {segments.map((seg) =>
              seg.count > 0 ? (
                <div
                  key={seg.label}
                  style={{ width: `${(seg.count / stats.total) * 100}%` }}
                  className={`${seg.color} transition-all duration-300`}
                  title={`${seg.label}: ${seg.count}`}
                />
              ) : null,
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/65">
            {segments.map((seg) => (
              <span key={seg.label} className="flex items-center gap-1.5">
                <span className={`inline-block h-2 w-2 rounded-full ${seg.color}`} />
                {seg.label}: <strong className="text-white">{seg.count}</strong>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
