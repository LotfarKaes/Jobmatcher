"use client";

import type { ReactNode } from "react";
import { DASHBOARD_JOB_MATCHES, type DashboardJobMatch } from "@/lib/dashboard/content";
import { ProfileMatchLoader, Spinner, type ProfileMatchLoadPhase } from "./JobSearchLoader";
import { JobMatchStrip } from "./JobMatchStrip";

type JobMatchListProps = {
  className?: string;
  matches?: DashboardJobMatch[];
  description?: string;
  action?: ReactNode;
  /** Show Save on each card (live AI match only). */
  showSaveOnCards?: boolean;
  isLoading?: boolean;
  loadingPhase?: ProfileMatchLoadPhase;
};

/** All saved job matches — shown on the AI match menu. */
export function JobMatchList({
  className = "mt-10",
  matches = DASHBOARD_JOB_MATCHES,
  description = "Four roles ranked against your profile (demo data).",
  action,
  showSaveOnCards = false,
  isLoading = false,
  loadingPhase = "matching",
}: JobMatchListProps) {
  return (
    <section className={`w-full max-w-[96rem] ${className}`} aria-labelledby="job-matches-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 id="job-matches-heading" className="text-lg font-bold text-white sm:text-xl">
            Saved roles <span className="text-accent">deep match</span>
          </h2>
          {isLoading ? (
            <p className="mt-1 inline-flex items-center gap-2 text-sm text-white/70" aria-live="polite">
              <Spinner className="h-3.5 w-3.5 text-accent" />
              {loadingPhase === "reading" ? "Processing your CV…" : "Finding your best matches…"}
            </p>
          ) : description ? (
            <p className="mt-1 text-sm text-white/55">{description}</p>
          ) : null}
        </div>
        {action ? <div className="w-full shrink-0 sm:w-auto [&_button]:w-full sm:[&_button]:w-auto">{action}</div> : null}
      </div>
      {isLoading ? <ProfileMatchLoader phase={loadingPhase} /> : null}
      {!isLoading && matches.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-white/60">
          No live ads matched this profile. Replace the CV with one that lists a job title and a city.
        </p>
      ) : !isLoading ? (
        <ul className="mt-5 flex flex-col gap-4">
          {matches.map((match, index) => (
            <li key={match.id}>
              <JobMatchStrip match={match} index={index} showSave={showSaveOnCards} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}