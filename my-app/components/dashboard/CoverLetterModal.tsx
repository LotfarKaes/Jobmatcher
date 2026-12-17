"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import { downloadCoverLetterPdf } from "@/lib/cover-letter/download-pdf";
import {
  coverLetterKeyForMatch,
  loadStoredCoverLetter,
  saveStoredCoverLetter,
} from "@/lib/cover-letter/storage";
import { Spinner } from "./JobSearchLoader";

type CoverLetterModalProps = {
  match: DashboardJobMatch;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
};

export function CoverLetterModal({ match, open, onClose, onSaved }: CoverLetterModalProps) {
  const { job, fit } = match;
  const storageKey = coverLetterKeyForMatch(match);
  const [letter, setLetter] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const persistLetter = useCallback(
    (text: string) => {
      saveStoredCoverLetter(storageKey, text, { jobTitle: job.title, company: job.company });
      onSaved?.();
    },
    [storageKey, job.title, job.company, onSaved],
  );

  const fetchFromApi = useCallback(async () => {
      setLoading(true);
      setError(null);
      setFromCache(false);

      try {
        const response = await fetch("/api/cover-letter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company: job.company,
            title: job.title,
            unit: job.unit,
            location: job.location,
            salary: job.salary,
            summary: fit.summary,
            headline: fit.headline,
            tags: job.tags,
          }),
        });
        const body: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof body === "object" && body !== null && "error" in body && typeof (body as { error: unknown }).error === "string"
              ? (body as { error: string }).error
              : "Could not generate cover letter";
          throw new Error(message);
        }
        const text =
          typeof body === "object" && body !== null && "letter" in body && typeof (body as { letter: unknown }).letter === "string"
            ? (body as { letter: string }).letter
            : null;
        if (!text) throw new Error("Empty response from server");
        setLetter(text);
        persistLetter(text);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not generate cover letter");
      } finally {
        setLoading(false);
      }
  }, [fit.headline, fit.summary, job, persistLetter, storageKey]);

  useEffect(() => {
    if (!open) {
      setLetter(null);
      setError(null);
      setFromCache(false);
      setCopied(false);
      setLoading(false);
      return;
    }

    const cached = loadStoredCoverLetter(storageKey);
    if (cached) {
      setLetter(cached.letter);
      setFromCache(true);
      setLoading(false);
      return;
    }

    void fetchFromApi();
  }, [open, storageKey, fetchFromApi]);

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

  const dialog = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cover-letter-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[min(92vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-midnight shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="shrink-0 border-b border-white/10 bg-midnight-card/90 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="cover-letter-title" className="text-lg font-bold text-white">
                Cover letter
              </h2>
              <p className="mt-1 text-sm text-white/60">
                {job.title} · {job.company}
              </p>
              <p className="mt-1 text-xs text-white/45">
                ~150 words · English · from your CV profile
                {fromCache ? (
                  <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">Saved locally</span>
                ) : null}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/80 hover:bg-white/5"
              aria-label="Close"
            >
              Close
            </button>
          </div>
        </header>

        <CoverLetterBody loading={loading} error={error} letter={letter} onRetry={() => void fetchFromApi()} />

        <footer className="shrink-0 border-t border-white/10 bg-midnight-card/95 px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              disabled={!letter || loading}
              onClick={() => letter && downloadCoverLetterPdf(letter, job.company)}
              className="inline-flex w-full items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-midnight shadow-glow-yellow hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              Download PDF
            </button>
            <button
              type="button"
              disabled={!letter || loading}
              onClick={async () => {
                if (!letter) return;
                try {
                  await navigator.clipboard.writeText(letter);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  /* ignore */
                }
              }}
              className="inline-flex w-full items-center justify-center rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:border-accent/40 disabled:opacity-40 sm:w-auto"
            >
              {copied ? "Copied!" : "Copy text"}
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

function CoverLetterBody({
  loading,
  error,
  letter,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  letter: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16" role="status">
          <Spinner className="h-10 w-10 text-accent" />
          <p className="mt-4 text-sm font-medium text-white/80">Writing your cover letter…</p>
          <p className="mt-1 text-xs text-white/45">This takes a few seconds.</p>
        </div>
      ) : null}

      {!loading && error ? (
        <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200" role="alert">
          {error}{" "}
          <button type="button" className="font-semibold underline" onClick={onRetry}>
            Try again
          </button>
        </p>
      ) : null}

      {!loading && letter ? (
        <article className="rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/90 sm:text-[15px]">{letter}</p>
        </article>
      ) : null}
    </div>
  );
}