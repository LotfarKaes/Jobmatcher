"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { KanbanCardData } from "@/lib/dashboard/kanban-content";
import { loadKanbanBoard } from "@/lib/dashboard/kanban-storage";
import { InterviewPrepJobCard } from "./InterviewPrepJobCard";

/** Lists jobs in the Kanban **Interview** column — generate Q&A in a modal per card. */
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
            Tap <strong className="font-semibold text-white/70">Generate interview questions</strong> on a card for
            AI practice Q&amp;A (saved in this browser).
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
            <li key={i} className="h-52 animate-pulse rounded-xl border border-white/10 bg-midnight-card/60" />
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
            <InterviewPrepJobCard key={card.id} card={card} progress={card.progress} />
          ))}
        </ul>
      )}
    </div>
  );
}