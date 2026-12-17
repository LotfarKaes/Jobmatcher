"use client";

import type { ReactNode } from "react";

type AsyncLoaderProps = {
  message?: string;
  hint?: string;
  compact?: boolean;
  skeleton?: ReactNode;
};

function AsyncLoadingPanel({
  message,
  hint = "This usually takes a few seconds.",
  compact = false,
  skeleton,
}: AsyncLoaderProps) {
  if (compact) {
    return (
      <div
        className="mt-4 flex items-center justify-center gap-3 rounded-xl border border-accent/25 bg-accent/5 px-4 py-3"
        role="status"
        aria-live="polite"
      >
        <Spinner className="h-5 w-5 text-accent" />
        <p className="text-sm font-medium text-white/85">{message}</p>
      </div>
    );
  }

  return (
    <div className="mt-6" role="status" aria-live="polite" aria-busy="true">
      <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-midnight-card/50 px-6 py-8 text-center">
        <Spinner className="h-10 w-10 text-accent" />
        <p className="mt-4 text-sm font-semibold text-white">{message}</p>
        <p className="mt-1 max-w-xs text-xs text-white/45">{hint}</p>
        <LoadingBar className="mx-auto mt-6 h-1 w-full max-w-xs" />
      </div>
      {skeleton}
    </div>
  );
}

export function JobSearchLoader({
  message = "Searching Platsbanken for job ads…",
  compact = false,
}: Omit<AsyncLoaderProps, "skeleton" | "hint">) {
  return (
    <AsyncLoadingPanel
      message={message}
      compact={compact}
      skeleton={compact ? null : <JobSearchSkeletonCards count={4} className="mt-5" />}
    />
  );
}

export type ProfileMatchLoadPhase = "reading" | "matching";

export function ProfileMatchLoader({ phase, compact = false }: { phase: ProfileMatchLoadPhase; compact?: boolean }) {
  const message =
    phase === "reading"
      ? "Reading and analyzing your CV…"
      : "Ranking live jobs against your profile…";
  const hint =
    phase === "reading"
      ? "We extract skills, title, and location for matching."
      : "Searching Platsbanken and scoring fit against your CV.";

  return (
    <AsyncLoadingPanel
      message={message}
      hint={hint}
      compact={compact}
      skeleton={compact ? null : <JobMatchSkeletonCards count={3} className="mt-5" />}
    />
  );
}

export function JobMatchSkeletonCards({ count = 3, className = "" }: { count?: number; className?: string }) {
  return (
    <ul className={`flex flex-col gap-4 ${className}`} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="animate-pulse overflow-hidden rounded-2xl border border-white/10 bg-midnight-card/60"
        >
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 space-y-3 p-5 sm:p-6">
              <div className="h-3 w-24 rounded bg-white/10" />
              <div className="h-5 w-4/5 max-w-lg rounded bg-white/10" />
              <div className="h-3 w-2/3 max-w-sm rounded bg-white/8" />
              <div className="flex gap-2 pt-1">
                <div className="h-6 w-16 rounded-full bg-white/8" />
                <div className="h-6 w-20 rounded-full bg-white/8" />
              </div>
            </div>
            <div className="border-t border-white/10 bg-white/[0.02] p-5 sm:min-w-[14rem] lg:border-l lg:border-t-0">
              <div className="mx-auto h-28 w-28 rounded-full border-4 border-white/10" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function JobSearchSkeletonCards({ count = 3, className = "" }: { count?: number; className?: string }) {
  return (
    <ul className={`space-y-3 ${className}`} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="animate-pulse rounded-2xl border border-white/10 bg-midnight-card/60 p-4 sm:p-5"
        >
          <div className="h-4 w-3/4 max-w-md rounded bg-white/10" />
          <div className="mt-3 h-3 w-1/2 max-w-xs rounded bg-white/8" />
          <div className="mt-4 flex gap-2">
            <div className="h-6 w-20 rounded-lg bg-white/8" />
            <div className="h-6 w-24 rounded-lg bg-white/8" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

function LoadingBar({ className }: { className?: string }) {
  return (
    <div className={`overflow-hidden rounded-full bg-white/10 ${className ?? ""}`}>
      <div className="h-full animate-pulse rounded-full bg-gradient-to-r from-brand via-accent to-brand" />
    </div>
  );
}