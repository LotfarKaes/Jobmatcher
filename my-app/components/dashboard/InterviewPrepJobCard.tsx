"use client";

import { useState, useSyncExternalStore } from "react";
import type { KanbanCardData } from "@/lib/dashboard/kanban-content";
import { hasStoredInterview } from "@/lib/interview/storage";
import { KanbanCard } from "./kanban/KanbanCard";
import { InterviewPrepModal } from "./InterviewPrepModal";

type InterviewPrepJobCardProps = {
  card: KanbanCardData;
  progress?: { label: string; percent: number };
};

export function InterviewPrepJobCard({ card, progress }: InterviewPrepJobCardProps) {
  const [open, setOpen] = useState(false);
  const saved = useInterviewSaved(card.id);

  return (
    <li className="flex min-h-0 flex-col gap-2">
      {progress ? <ReadinessBar progress={progress} /> : null}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-midnight/30 p-2">
        <KanbanCard card={card} showViewButton={false} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-4 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent/20"
        >
          <IconSparkles />
          {saved ? "View interview questions" : "Generate interview questions"}
        </button>
        {saved ? (
          <p className="text-center text-[10px] font-medium text-emerald-300/90">Saved on this device</p>
        ) : null}
      </div>
      <InterviewPrepModal
        card={card}
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => window.dispatchEvent(new Event("interview-prep-storage-updated"))}
      />
    </li>
  );
}

function useInterviewSaved(cardId: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const handler = () => onStoreChange();
      window.addEventListener("interview-prep-storage-updated", handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener("interview-prep-storage-updated", handler);
        window.removeEventListener("storage", handler);
      };
    },
    () => hasStoredInterview(cardId),
    () => false,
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
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-r from-brand to-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function IconSparkles() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9ZM11.5 9.5 9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5ZM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15Z" />
    </svg>
  );
}