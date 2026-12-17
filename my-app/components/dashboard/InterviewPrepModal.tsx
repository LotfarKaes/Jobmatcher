"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { KanbanCardData } from "@/lib/dashboard/kanban-content";
import { loadStoredInterview, saveStoredInterview } from "@/lib/interview/storage";
import type { InterviewQuestion } from "@/lib/schemas/interview";
import { Spinner } from "./JobSearchLoader";

type InterviewPrepModalProps = {
  card: KanbanCardData;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
};

export function InterviewPrepModal({ card, open, onClose, onSaved }: InterviewPrepModalProps) {
  const [data, setData] = useState<InterviewQuestion | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const persist = useCallback(
    (interview: InterviewQuestion) => {
      saveStoredInterview(card.id, interview, { jobTitle: card.title, company: card.company });
      onSaved?.();
    },
    [card.id, card.title, card.company, onSaved],
  );

  const fetchFromApi = useCallback(async () => {
    setLoading(true);
    setError(null);
    setFromCache(false);

    try {
      const description = [card.description, card.footer].filter(Boolean).join(" · ");
      const response = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: card.title,
          company: card.company,
          description,
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof body === "object" && body !== null && "error" in body && typeof (body as { error: unknown }).error === "string"
            ? (body as { error: string }).error
            : "Could not generate interview questions";
        throw new Error(message);
      }
      const interview =
        typeof body === "object" && body !== null && "interview" in body
          ? (body as { interview: InterviewQuestion }).interview
          : null;
      if (!interview?.question1) throw new Error("Empty response from server");
      setData(interview);
      persist(interview);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not generate interview questions");
    } finally {
      setLoading(false);
    }
  }, [card, persist]);

  useEffect(() => {
    if (!open) {
      setData(null);
      setError(null);
      setFromCache(false);
      setCopied(false);
      setLoading(false);
      return;
    }

    const cached = loadStoredInterview(card.id);
    if (cached) {
      setData({
        question1: cached.question1,
        answer1: cached.answer1,
        question2: cached.question2,
        answer2: cached.answer2,
      });
      setFromCache(true);
      return;
    }

    void fetchFromApi();
  }, [open, card.id, fetchFromApi]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !mounted) return null;

  const plainText = data
    ? [
        `Interview prep: ${card.title} (${card.company})`,
        "",
        `Q1: ${data.question1}`,
        `A1: ${data.answer1}`,
        "",
        `Q2: ${data.question2}`,
        `A2: ${data.answer2}`,
      ].join("\n")
    : "";

  const dialog = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interview-prep-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[min(92vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-midnight shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="shrink-0 border-b border-white/10 bg-midnight-card/90 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="interview-prep-title" className="text-lg font-bold text-white">
                Interview questions
              </h2>
              <p className="mt-1 text-sm text-white/60">
                {card.title} · {card.company}
              </p>
              <p className="mt-1 text-xs text-white/45">
                2 questions with example answers · English
                {fromCache ? (
                  <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">Saved locally</span>
                ) : null}
              </p>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/80 hover:bg-white/5">
              Close
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex flex-col items-center py-16" role="status">
              <Spinner className="h-10 w-10 text-accent" />
              <p className="mt-4 text-sm font-medium text-white/80">Generating interview questions…</p>
            </div>
          ) : null}
          {error ? (
            <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}{" "}
              <button type="button" className="font-semibold underline" onClick={() => void fetchFromApi()}>
                Try again
              </button>
            </p>
          ) : null}
          {data && !loading ? (
            <ul className="space-y-4">
              {(
                [
                  { q: data.question1, a: data.answer1 },
                  { q: data.question2, a: data.answer2 },
                ] as const
              ).map((pair, index) => (
                <li key={index} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-accent">Question {index + 1}</p>
                  <p className="mt-2 text-sm font-semibold leading-relaxed text-white">{pair.q}</p>
                  <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-white/45">Example answer</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/75">{pair.a}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <footer className="shrink-0 border-t border-white/10 bg-midnight-card/95 px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={!data || loading}
              onClick={async () => {
                if (!plainText) return;
                try {
                  await navigator.clipboard.writeText(plainText);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  /* ignore */
                }
              }}
              className="inline-flex w-full items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-midnight shadow-glow-yellow hover:bg-accent-bright disabled:opacity-40 sm:w-auto"
            >
              {copied ? "Copied!" : "Copy all"}
            </button>
            <button
              type="button"
              onClick={() => void fetchFromApi()}
              disabled={loading}
              className="inline-flex w-full items-center justify-center rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium text-white/75 hover:text-white disabled:opacity-40 sm:ml-auto sm:w-auto"
            >
              {loading ? "Generating…" : "Regenerate"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}