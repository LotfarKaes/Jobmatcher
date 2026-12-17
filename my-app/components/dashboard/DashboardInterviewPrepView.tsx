"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { KanbanCardData } from "@/lib/dashboard/kanban-content";
import { loadKanbanBoard } from "@/lib/dashboard/kanban-storage";
import { KanbanCard } from "./kanban/KanbanCard";

/** Lists jobs in the Kanban **Interview** column (same data as `/dashboard/kanban`). */
export function DashboardInterviewPrepView() {
  const [cards, setCards] = useState<KanbanCardData[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const syncFromKanban = useCallback(() => {
    setCards(loadKanbanBoard().interview);
    setHydrated(true);
  }, []);

  useEffect(() => {
    syncFromKanban();
    window.addEventListener("kanban-storage-updated", syncFromKanban);
    return () => window.removeEventListener("kanban-storage-updated", syncFromKanban);
  }, [syncFromKanban]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Interview prep</h1>
          <p className="mt-1 max-w-xl text-sm text-white/55">
            Roles in the <span className="text-white/75">Interview</span> column on your Kanban board.
            Move cards there on the board to see them here.
          </p>
        </div>
        <Link
          href="/dashboard/kanban"
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white/85 transition hover:border-accent/40 hover:text-accent"
        >
          Open Kanban board
        </Link>
      </header>

      {!hydrated ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {Array.from({ length: 3 }, (_, i) => (
            <li
              key={i}
              className="h-44 animate-pulse rounded-xl border border-white/10 bg-midnight-card/60"
            />
          ))}
        </ul>
      ) : cards.length === 0 ? (
        <section className="glass-panel rounded-2xl p-8 text-center sm:p-10">
          <p className="text-sm font-semibold text-white">No interviews scheduled yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/50">
            Drag a job to the <strong className="font-semibold text-white/70">Interview</strong>{" "}
            column on the Kanban board, or add a card there directly.
          </p>
          <Link
            href="/dashboard/kanban"
            className="mt-6 inline-flex rounded-xl bg-accent/15 px-4 py-2 text-sm font-semibold text-accent ring-1 ring-accent/35 transition hover:bg-accent/25"
          >
            Go to Kanban board
          </Link>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Link key={card.id}
              href={`/dashboard/interviewprep/${card.id}`}
              className="flex min-h-0 flex-col gap-2"
            >
              {card.progress ? <ReadinessBar progress={card.progress} /> : null}
              <KanbanCard card={card} showViewButton={false} />
            </Link>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReadinessBar({ progress }: { progress: { label: string; percent: number } }) {
  const pct = Math.min(100, Math.max(0, progress.percent));
  return (
    <div className="rounded-xl border border-white/10 bg-midnight/50 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-white/70">{progress.label}</span>
        <span className="font-bold text-accent">{pct}%</span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={progress.label}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}