"use client";

import { useEffect, useState } from "react";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import type { CvProfile } from "@/lib/cv/profile";
import { JobMatchList } from "./JobMatchList";
import { CvFileInput, useStoredCv } from "./useStoredCv";

const DEMO_DESCRIPTION = "Four roles ranked against your profile (demo data).";

/** Demo cards stay until a saved CV profile can rank live Platsbanken ads. */
export function DashboardAiMatchView() {
  const { profile, error, reading, openPicker, inputRef, onFile } = useStoredCv();
  const [live, setLive] = useState<DashboardJobMatch[] | null>(null);
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) {
      setLive(null);
      setMatching(false);
      return;
    }

    const controller = new AbortController();
    setMatching(true);
    setMatchError(null);

    async function load() {
      try {
        const response = await fetch("/api/match", { method: "POST", signal: controller.signal });
        const body: unknown = await response.json();
        if (!response.ok) {
          const message = isRecord(body) && typeof body.error === "string" ? body.error : "Could not match that profile";
          throw new Error(message);
        }
        const matches = isRecord(body) && Array.isArray(body.matches) ? body.matches.filter(isMatch) : [];
        if (!controller.signal.aborted) {
          setLive(matches);
          setMatching(false);
        }
      } catch (caught) {
        if (controller.signal.aborted) return;
        setLive(null);
        setMatchError(caught instanceof Error ? caught.message : "Could not match that profile");
        setMatching(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [profile]);

  const showingLive = live !== null;
  const description = showingLive && profile ? profileSummary(profile) : DEMO_DESCRIPTION;

  return (
    <>
      <CvFileInput inputRef={inputRef} onFile={(file) => void onFile(file)} />
      {matchError || error ? (
        <p className="mb-3 text-sm text-rose-300" role="alert">
          {matchError || error} The sample matches stay on screen.
        </p>
      ) : null}
      <JobMatchList
        className="mt-0"
        matches={showingLive ? live : undefined}
        description={description}
        action={
          <button
            type="button"
            onClick={openPicker}
            disabled={reading || matching}
            className="rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20 disabled:opacity-60"
          >
            {reading || matching ? "Reading CV…" : profile ? "Replace CV" : "Upload your CV"}
          </button>
        }
      />
    </>
  );
}

function profileSummary(profile: CvProfile): string {
  const focus = [...profile.titles.slice(0, 1), ...profile.skills.slice(0, 4)].join(", ");
  const place = profile.city ? ` in ${profile.city}` : "";
  const lead = focus ? `${focus}${place}` : profile.fileName;
  return `Saved profile from ${profile.fileName}: ${lead}. Live Platsbanken ads ranked against that profile.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMatch(value: unknown): value is DashboardJobMatch {
  if (!isRecord(value) || typeof value.id !== "string" || !isRecord(value.job) || !isRecord(value.fit)) {
    return false;
  }
  return typeof value.job.title === "string" && Array.isArray(value.job.tags) && typeof value.fit.percent === "number";
}
