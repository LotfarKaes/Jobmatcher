"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import { readJsonResponse } from "@/lib/api/read-json-response";
import { formatCvSize } from "@/lib/dashboard/cv-file";
import type { KanbanCardData } from "@/lib/dashboard/kanban-content";
import { loadKanbanBoard } from "@/lib/dashboard/kanban-storage";
import { CvFileInput, useStoredCv } from "./useStoredCv";

type DashboardCvOverviewProps = {
  firstName: string;
};

/** My CV overview. Empty until a resume is chosen, then the current matches and saved jobs appear. */
export function DashboardCvOverview({ firstName }: DashboardCvOverviewProps) {
  const { cv, profile, error, openPicker, inputRef, onFile } = useStoredCv();
  const [matches, setMatches] = useState<DashboardJobMatch[] | null>(null);
  const [matching, setMatching] = useState(false);
  const [savedJobs, setSavedJobs] = useState<KanbanCardData[]>([]);
  const [savedHydrated, setSavedHydrated] = useState(false);

  const syncSavedJobs = useCallback(() => {
    setSavedJobs(loadKanbanBoard().saved);
    setSavedHydrated(true);
  }, []);

  useEffect(() => {
    syncSavedJobs();
    window.addEventListener("kanban-storage-updated", syncSavedJobs);
    return () => window.removeEventListener("kanban-storage-updated", syncSavedJobs);
  }, [syncSavedJobs]);

  useEffect(() => {
    if (!profile) {
      setMatches(null);
      setMatching(false);
      return;
    }

    const controller = new AbortController();
    setMatching(true);

    async function load() {
      try {
        const response = await fetch("/api/match", { method: "POST", signal: controller.signal });
        const body: unknown = await readJsonResponse(response);
        if (!response.ok) {
          if (!controller.signal.aborted) setMatches([]);
          return;
        }
        const list =
          isRecord(body) && Array.isArray(body.matches) ? body.matches.filter(isDashboardJobMatch) : [];
        if (!controller.signal.aborted) setMatches(list);
      } catch (caught) {
        if (controller.signal.aborted || isAbortError(caught)) return;
        setMatches([]);
      } finally {
        if (!controller.signal.aborted) setMatching(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [profile]);

  return (
    <section className="mx-auto w-full max-w-3xl" aria-labelledby="cv-overview-heading">
      <h1 id="cv-overview-heading" className="text-2xl font-bold tracking-tight text-white">
        Hello, {firstName} <span aria-hidden>👋</span>
      </h1>
      <p className="mt-1 text-sm text-white/55">Here is an overview of your job search.</p>

      <CvFileInput inputRef={inputRef} onFile={(file) => void onFile(file)} />

      <OverviewSection
        title="Your CV"
        actionLabel="Upload new"
        actionIcon={<UploadIcon />}
        onAction={openPicker}
      >
        {cv || profile ? (
          <article className="glass-panel rounded-2xl px-5 py-4">
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/30">
                <DocumentIcon />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{profile?.fileName ?? cv?.name}</p>
                <p className="mt-0.5 text-xs text-white/50">
                  {cv ? `${formatCvSize(cv.size)} · ` : ""}
                  {profile ? "Profile saved for AI match" : "Ready for matching"}
                </p>
              </div>
            </div>
            {profile && (profile.skills.length > 0 || profile.titles.length > 0 || profile.city) ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {profile.titles.slice(0, 2).map((title) => (
                  <li key={title} className="rounded-md bg-accent/15 px-2 py-1 text-[11px] font-semibold text-accent ring-1 ring-accent/30">
                    {title}
                  </li>
                ))}
                {profile.skills.map((skill) => (
                  <li key={skill} className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-white/75 ring-1 ring-white/10">
                    {skill}
                  </li>
                ))}
                {profile.city ? (
                  <li className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-white/75 ring-1 ring-white/10">
                    {profile.city}
                  </li>
                ) : null}
              </ul>
            ) : null}
          </article>
        ) : (
          <EmptyPanel>
            <IconBubble>
              <UploadIcon />
            </IconBubble>
            <p className="mt-4 text-base font-semibold text-white">No CV uploaded</p>
            <p className="mt-1 text-sm text-white/50">
              Upload your resume to get AI matches against job postings.
            </p>
            {error ? <p className="mt-2 text-sm text-rose-300">{error}</p> : null}
            <button
              type="button"
              onClick={openPicker}
              className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-midnight transition hover:bg-accent-bright"
            >
              Upload CV
            </button>
          </EmptyPanel>
        )}
      </OverviewSection>

      <OverviewSection title="Your matches" href="/dashboard/ai-match" actionLabel="All jobs" actionIcon={<JobsIcon />}>
        {!profile ? (
          <EmptyPanel>
            <IconBubble>
              <SparkIcon />
            </IconBubble>
            <p className="mt-4 text-sm text-white/55">Upload and analyze your resume to see matches.</p>
          </EmptyPanel>
        ) : matching && matches === null ? (
          <ul className="space-y-3" aria-hidden>
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="h-16 animate-pulse rounded-2xl border border-white/10 bg-midnight-card/60" />
            ))}
          </ul>
        ) : matches && matches.length > 0 ? (
          <ul className="space-y-3">
            {matches.map((match) => {
              const jobHref = matchJobHref(match);
              return (
                <li key={match.id}>
                  <Link
                    href={jobHref}
                    className="glass-panel flex items-center justify-between gap-3 rounded-2xl px-4 py-3 transition hover:border-accent/40"
                    {...(jobHref.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    <span className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/45">
                        {match.job.company}
                      </span>
                      <span className="mt-0.5 block truncate text-sm font-semibold text-white">
                        {match.job.title}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-md bg-accent/15 px-2 py-1 text-xs font-bold text-accent ring-1 ring-accent/30">
                      {match.fit.percent}%
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyPanel>
            <IconBubble>
              <SparkIcon />
            </IconBubble>
            <p className="mt-4 text-sm text-white/55">
              No live matches yet. Try AI match or update your CV with clearer skills and location.
            </p>
            <Link
              href="/dashboard/ai-match"
              className="mt-4 inline-block text-sm font-semibold text-accent hover:underline"
            >
              Open AI match
            </Link>
          </EmptyPanel>
        )}
      </OverviewSection>

      <OverviewSection title="Saved jobs" href="/dashboard/kanban" actionLabel="All saved" actionIcon={<JobsIcon />}>
        {!savedHydrated ? (
          <ul className="space-y-3" aria-hidden>
            {Array.from({ length: 2 }, (_, i) => (
              <li key={i} className="h-16 animate-pulse rounded-2xl border border-white/10 bg-midnight-card/60" />
            ))}
          </ul>
        ) : savedJobs.length > 0 ? (
          <ul className="space-y-3">
            {savedJobs.map((job) => {
              const href =
                job.actionLink && /^https?:\/\//i.test(job.actionLink)
                  ? job.actionLink
                  : "/dashboard/kanban";
              return (
                <li key={job.id}>
                  <Link
                    href={href}
                    className="glass-panel flex items-center justify-between gap-3 rounded-2xl px-4 py-3 transition hover:border-accent/40"
                    {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <span className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/45">
                        {job.company}
                      </span>
                      <span className="mt-0.5 block truncate text-sm font-semibold text-white">{job.title}</span>
                      {job.savedSource ? (
                        <span className="mt-1 inline-block rounded-md bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent ring-1 ring-accent/25">
                          Source: {job.savedSource}
                        </span>
                      ) : null}
                      {job.footer ? <span className="mt-0.5 block text-xs text-white/45">{job.footer}</span> : null}
                    </span>
                    {job.matchPercent != null ? (
                      <span className="shrink-0 rounded-md bg-accent/15 px-2 py-1 text-xs font-bold text-accent ring-1 ring-accent/30">
                        {job.matchPercent}%
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyPanel>
            <IconBubble>
              <JobsIcon />
            </IconBubble>
            <p className="mt-4 text-sm text-white/55">Save jobs from Job search or AI match to see them here.</p>
            <Link href="/dashboard" className="mt-4 inline-block text-sm font-semibold text-accent hover:underline">
              Browse jobs
            </Link>
          </EmptyPanel>
        )}
      </OverviewSection>
    </section>
  );
}

function OverviewSection({
  title,
  actionLabel,
  actionIcon,
  href,
  onAction,
  children,
}: {
  title: string;
  actionLabel: string;
  actionIcon: ReactNode;
  href?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  const actionClass = "inline-flex items-center gap-1.5 text-xs font-medium text-white/50 transition hover:text-accent";
  return (
    <section className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        {href ? (
          <Link href={href} className={actionClass}>
            {actionIcon}
            {actionLabel}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className={actionClass}>
            {actionIcon}
            {actionLabel}
          </button>
        )}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function EmptyPanel({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center">
      {children}
    </div>
  );
}

function IconBubble({ children }: { children: ReactNode }) {
  return (
    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white/70">
      {children}
    </span>
  );
}

function UploadIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 13.5V4.5m0 0L6.5 8M10 4.5 13.5 8" />
      <path strokeLinecap="round" d="M4.5 15.5h11" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M10 2.2 11.1 7 15.8 8 11.1 9.1 10 13.8 8.9 9.1 4.2 8 8.9 7 10 2.2Zm5.2 8.3.6 2.2 2.2.6-2.2.6-.6 2.2-.6-2.2-2.2-.6 2.2-.6.6-2.2Z" />
    </svg>
  );
}

function JobsIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 7.5h13v8.2a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3V7.5Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.2 7.4V5.8A1.3 1.3 0 0 1 8.5 4.5h3a1.3 1.3 0 0 1 1.3 1.3v1.6" />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 3.5h5.2L15 7.3V16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 3.6V7.4h3.8" />
    </svg>
  );
}

function matchJobHref(match: DashboardJobMatch): string {
  const direct = match.job.url?.trim();
  if (direct) return direct;
  const id = match.job.jobId.trim();
  if (id && /^[\w-]+$/.test(id) && !id.startsWith("match-")) {
    return `https://arbetsformedlingen.se/platsbanken/annonser/${encodeURIComponent(id)}`;
  }
  return "/dashboard/ai-match";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAbortError(caught: unknown): boolean {
  return caught instanceof DOMException
    ? caught.name === "AbortError"
    : caught instanceof Error && caught.name === "AbortError";
}

function isDashboardJobMatch(value: unknown): value is DashboardJobMatch {
  if (!isRecord(value) || typeof value.id !== "string" || !isRecord(value.job) || !isRecord(value.fit)) {
    return false;
  }
  return typeof value.job.title === "string" && typeof value.fit.percent === "number";
}
