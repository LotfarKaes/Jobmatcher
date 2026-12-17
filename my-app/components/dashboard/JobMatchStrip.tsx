"use client";

import type { ReactNode } from "react";
import { useId, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import { hasStoredCoverLetter, coverLetterKeyForMatch } from "@/lib/cover-letter/storage";
import { CoverLetterModal } from "./CoverLetterModal";
import { CoverLetterActionButton, SaveJobMatchButton } from "./JobStripActions";

type JobMatchStripProps = {
  match: DashboardJobMatch;
  index?: number;
  /** Live Platsbanken matches from AI match — show Save to Kanban. */
  showSave?: boolean;
};

/**
 * One row = job details + fit score in a single card (no gap between sides).
 */
export function JobMatchStrip({ match, index = 0, showSave = false }: JobMatchStripProps) {
  const { job, fit } = match;
  const [coverLetterOpen, setCoverLetterOpen] = useState(false);
  const letterKey = coverLetterKeyForMatch(match);
  const letterSaved = useCoverLetterSaved(letterKey);
  const reduceMotion = useReducedMotion();
  const gradientId = useId();
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (fit.percent / 100) * circumference;

  return (
    <motion.article
      className="glass-panel relative overflow-hidden rounded-2xl"
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: index * 0.06, duration: 0.4 }}
    >
      {showSave ? (
        <div className="absolute right-4 top-4 z-10 sm:right-5 sm:top-5">
          <SaveJobMatchButton match={match} />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col lg:flex-row lg:items-stretch">
        {/* Job block */}
        <div
          className={`min-w-0 flex-1 p-4 sm:p-6 lg:p-7 ${showSave ? "pt-12 sm:pt-6" : ""}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
              <LogoBox text={job.logoText} />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45 sm:text-[11px]">
                  {job.company} • {job.unit}
                </p>
                <h3 className="mt-1 text-lg font-bold leading-snug text-white sm:text-xl">
                  {jobViewUrl(job) ? (
                    <a
                      href={jobViewUrl(job)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition hover:text-accent"
                    >
                      {job.title}
                    </a>
                  ) : (
                    job.title
                  )}
                </h3>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <MetaPill icon="⌖" variant="accent">
                {job.location}
              </MetaPill>
              <MetaPill icon="◷">{job.indexedAgo}</MetaPill>
            </div>
            <MetaPill icon="€" variant="accent" className="max-w-full sm:inline-flex">
              <span className="truncate">{job.salary}</span>
            </MetaPill>
          </div>

          <ul className="mt-4 flex flex-wrap gap-2">
            {job.tags.map((tag) => {
              const isPrimary = tag === job.primaryTag;
              return (
                <li
                  key={tag}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ring-1 ${
                    isPrimary
                      ? "bg-accent/15 text-accent ring-accent/30"
                      : "bg-white/5 text-white/70 ring-white/10"
                  }`}
                >
                  {isPrimary ? (
                    <span
                      className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-accent"
                      aria-hidden
                    />
                  ) : null}
                  {tag}
                </li>
              );
            })}
          </ul>

          <div
            className={`mt-4 flex flex-wrap items-center gap-2 ${job.applyBy ? "justify-between" : "justify-end"}`}
          >
            {job.applyBy ? (
              <span className="rounded-md bg-rose-500/10 px-2 py-1 text-[10px] font-semibold text-rose-400 ring-1 ring-rose-500/30">
                {job.applyBy}
              </span>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {jobViewUrl(job) ? (
                <a
                  href={jobViewUrl(job)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 transition hover:border-accent/40 hover:text-accent"
                >
                  View job ↗
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {/* Fit + cover letter — right column */}
        <div className="flex flex-col border-t border-white/10 bg-midnight/40 p-4 sm:p-5 lg:w-[min(100%,21rem)] lg:shrink-0 lg:border-l lg:border-t-0 lg:px-6 lg:py-6 xl:w-[min(100%,22rem)]">
          {jobViewUrl(job) ? (
            <a
              href={jobViewUrl(job)!}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-4 w-full rounded-lg border border-accent/35 bg-accent/10 px-3 py-2 text-center text-xs font-semibold text-accent transition hover:bg-accent/20 lg:hidden"
            >
              View job ↗
            </a>
          ) : null}

          <div className="flex w-full flex-col items-center gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-accent/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-accent ring-1 ring-accent/35">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
              {fit.fitBadge}
            </span>

            <motion.div
              className="relative flex h-[7.5rem] w-[7.5rem] shrink-0 items-center justify-center"
              initial={false}
            >
              <svg
                className="-rotate-90"
                width="120"
                height="120"
                viewBox="0 0 120 120"
                aria-hidden
              >
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="9"
                />
                <motion.circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={`url(#${gradientId})`}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={
                    reduceMotion ? { strokeDashoffset: offset } : { strokeDashoffset: circumference }
                  }
                  whileInView={{ strokeDashoffset: offset }}
                  viewport={{ once: true }}
                  transition={{ duration: reduceMotion ? 0.2 : 0.85, ease: [0.22, 1, 0.36, 1] }}
                />
                <defs>
                  <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#facc15" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute text-center leading-none">
                <p className="text-2xl font-black tabular-nums text-white">{fit.percent}%</p>
                <p className="mt-0.5 text-[8px] font-bold uppercase tracking-widest text-white/45">
                  {fit.ringLabel}
                </p>
              </div>
            </motion.div>

            <CoverLetterActionButton
              onClick={() => setCoverLetterOpen(true)}
              saved={letterSaved}
            />
          </div>
        </div>
      </div>
      <CoverLetterModal
        match={match}
        open={coverLetterOpen}
        onClose={() => setCoverLetterOpen(false)}
        onSaved={() => window.dispatchEvent(new Event("cover-letter-storage-updated"))}
      />
    </motion.article>
  );
}

function useCoverLetterSaved(key: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const handler = () => onStoreChange();
      window.addEventListener("cover-letter-storage-updated", handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener("cover-letter-storage-updated", handler);
        window.removeEventListener("storage", handler);
      };
    },
    () => hasStoredCoverLetter(key),
    () => false,
  );
}

function jobViewUrl(job: DashboardJobMatch["job"]): string | null {
  const direct = job.url?.trim();
  if (direct) return direct;
  const id = job.jobId.trim();
  if (id && /^[\w-]+$/.test(id) && !id.startsWith("match-")) {
    return `https://arbetsformedlingen.se/platsbanken/annonser/${encodeURIComponent(id)}`;
  }
  return null;
}

function LogoBox({ text }: { text: string }) {
  return (
    <div
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-midnight text-sm font-bold text-white ring-1 ring-white/15 sm:h-14 sm:w-14"
      aria-hidden
    >
      {text}
    </div>
  );
}

function MetaPill({
  icon,
  children,
  variant = "default",
  className = "",
}: {
  icon: string;
  children: ReactNode;
  variant?: "default" | "accent";
  className?: string;
}) {
  const iconClass = variant === "accent" ? "text-accent" : "text-white/45";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-xs text-white/75 ring-1 ring-white/10 sm:text-sm ${className}`}
    >
      <span className={iconClass} aria-hidden>
        {icon}
      </span>
      {children}
    </span>
  );
}
