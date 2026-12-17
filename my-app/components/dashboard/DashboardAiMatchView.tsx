"use client";

import { useEffect, useState } from "react";
import type { DashboardJobMatch } from "@/lib/dashboard/content";
import { readJsonResponse } from "@/lib/api/read-json-response";
import { JobMatchList } from "./JobMatchList";
import { Spinner } from "./JobSearchLoader";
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
        const body: unknown = await readJsonResponse(response);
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
        if (controller.signal.aborted || isAbortError(caught)) return;
        setLive([]);
        setMatchError(null);
        setMatching(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [profile]);

  const isLoading = reading || matching;
  const loadingPhase = reading ? "reading" : "matching";
  const showingLive = live !== null;
  const hasError = Boolean(matchError || error);
  const description = showingLive ? "" : hasError ? "Upload or replace your CV to load live matches." : DEMO_DESCRIPTION;
  const listMatches = isLoading ? [] : showingLive ? live : hasError ? [] : undefined;

  return (
    <>
      <CvFileInput inputRef={inputRef} onFile={(file) => void onFile(file)} />
      {hasError ? (
        <p className="mb-3 text-sm text-rose-300" role="alert">
          {matchError || error}
        </p>
      ) : null}
      <JobMatchList
        className="mt-0"
        matches={isLoading ? [] : listMatches}
        isLoading={isLoading}
        loadingPhase={loadingPhase}
        showSaveOnCards={showingLive && Boolean(live?.length)}
        description={isLoading ? "" : description}
        action={
          <button
            type="button"
            onClick={openPicker}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20 disabled:cursor-wait disabled:opacity-70"
          >
            {reading ? (
              <>
                <Spinner className="h-4 w-4" />
                Reading CV…
              </>
            ) : matching ? (
              <>
                <Spinner className="h-4 w-4" />
                Matching…
              </>
            ) : profile ? (
              "Replace CV"
            ) : (
              "Upload your CV"
            )}
          </button>
        }
      />
    </>
  );
}

function isAbortError(caught: unknown): boolean {
  return caught instanceof DOMException
    ? caught.name === "AbortError"
    : caught instanceof Error && caught.name === "AbortError";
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
