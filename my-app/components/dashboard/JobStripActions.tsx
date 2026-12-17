"use client";

import { useCallback, useEffect, useState } from "react";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import {
  KANBAN_SAVE_SOURCE_AI_MATCH,
  addJobMatchToKanban,
  isJobMatchSavedInKanban,
  loadKanbanBoard,
} from "@/lib/dashboard/kanban-storage";
import { Spinner } from "./JobSearchLoader";

type SaveJobMatchButtonProps = {
  match: DashboardJobMatch;
  className?: string;
};

export function SaveJobMatchButton({ match, className = "" }: SaveJobMatchButtonProps) {
  const jobId = match.job.jobId;

  const readSaved = useCallback(() => {
    if (typeof window === "undefined") return false;
    return isJobMatchSavedInKanban(loadKanbanBoard(), jobId);
  }, [jobId]);

  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(readSaved());
    const onUpdate = () => setSaved(readSaved());
    window.addEventListener("kanban-storage-updated", onUpdate);
    return () => window.removeEventListener("kanban-storage-updated", onUpdate);
  }, [readSaved]);

  const handleSave = () => {
    addJobMatchToKanban(match, KANBAN_SAVE_SOURCE_AI_MATCH);
    setSaved(true);
  };

  return (
    <button
      type="button"
      onClick={handleSave}
      disabled={saved}
      aria-label={saved ? "Job saved to Kanban" : "Save job to Kanban"}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
        saved
          ? "cursor-default border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
          : "border border-accent/45 bg-accent/15 text-accent hover:bg-accent/25 active:scale-95"
      } ${className}`}
    >
      {saved ? (
        <>
          <IconBookmarkSaved className="h-3.5 w-3.5 shrink-0" />
          Saved
        </>
      ) : (
        <>
          <IconBookmarkSave className="h-3.5 w-3.5 shrink-0" />
          Save
        </>
      )}
    </button>
  );
}

function IconBookmarkSave({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
      />
    </svg>
  );
}

function IconBookmarkSaved({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6 4a2 2 0 012-2h8a2 2 0 012 2v18l-6-3-6 3V4z" />
    </svg>
  );
}

export function SaveKanbanButtonLabel({ saved }: { saved: boolean }) {
  return saved ? (
    <>
      <IconBookmarkSaved className="h-3.5 w-3.5 shrink-0" />
      Saved to Kanban
    </>
  ) : (
    <>
      <IconBookmarkSave className="h-3.5 w-3.5 shrink-0" />
      Save to Kanban
    </>
  );
}

type CoverLetterActionButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  saved?: boolean;
};

export function CoverLetterActionButton({
  onClick,
  disabled = false,
  busy = false,
  saved = false,
}: CoverLetterActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className="group relative flex w-full flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-center transition hover:border-accent/45 hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {saved ? (
        <span className="absolute right-2 top-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
          Saved
        </span>
      ) : null}
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/20 text-accent transition group-hover:bg-accent/20">
        {busy ? <Spinner className="h-5 w-5" /> : <IconAutoAwesome />}
      </span>
      <span className="text-[11px] font-semibold leading-tight text-white/85 group-hover:text-accent sm:text-xs">
        {busy ? "Opening…" : saved ? "View cover letter" : "1-Click Cover Letter"}
      </span>
    </button>
  );
}

function IconAutoAwesome() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9ZM11.5 9.5 9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5ZM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15Z" />
    </svg>
  );
}