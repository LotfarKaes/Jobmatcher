"use client";

import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import { mapJobTechHits, type JobAd } from "@/lib/jobtech/ads";
import { SWEDISH_COUNTIES } from "@/lib/jobtech/counties";
import { JOB_TYPES } from "@/lib/jobtech/job-types";
import { SWEDISH_MUNICIPALITIES } from "@/lib/jobtech/municipalities";
import { IconSearch } from "./DashboardIcons";
import {
  addJobAdToKanban,
  isAdSavedInKanban,
  loadKanbanBoard,
} from "@/lib/dashboard/kanban-storage";
import { JobSearchLoader, Spinner } from "./JobSearchLoader";
import { SaveKanbanButtonLabel } from "./JobStripActions";


const PAGE_SIZE = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Job search — live Platsbanken ads via `/api/jobtech/search`. */
export function DashboardJobSearchView() {
  const [draftSkill, setDraftSkill] = useState("");
  const [skill, setSkill] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [jobType, setJobType] = useState("");
  const [offset, setOffset] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [ads, setAds] = useState<JobAd[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const params = new URLSearchParams({
      q: skill,
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    if (city) params.set("municipality", city);
    else if (region) params.set("regions", region);
    if (jobType) params.set("jobType", jobType);

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/jobtech/search?${params.toString()}`, {
          signal: controller.signal,
        });
        const body: unknown = await response.json();
        if (!active) return;

        if (!response.ok || !isRecord(body)) {
          const message =
            isRecord(body) && typeof body.error === "string"
              ? body.error
              : "Could not load job ads";
          throw new Error(message);
        }

        const totalValue =
          isRecord(body.total) && typeof body.total.value === "number" ? body.total.value : 0;
        const hits = Array.isArray(body.hits) ? body.hits : [];
        setTotal(totalValue);
        setAds(mapJobTechHits(hits));
        setLoading(false);
      } catch (caught) {
        if (!active || (caught instanceof DOMException && caught.name === "AbortError")) return;
        setAds([]);
        setTotal(null);
        setError(caught instanceof Error ? caught.message : "Could not load job ads");
        setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [skill, region, city, jobType, offset, reloadKey]);

  const cities = useMemo(
    () =>
      region
        ? SWEDISH_MUNICIPALITIES.filter((item) => item.region === region)
        : SWEDISH_MUNICIPALITIES,
    [region],
  );

  function applySearch(next: { region?: string; city?: string; jobType?: string }) {
    const nextSkill = draftSkill.trim();
    const nextRegion = next.region ?? region;
    const nextCity = next.city ?? city;
    const nextJobType = next.jobType ?? jobType;
    if (
      nextSkill === skill &&
      nextRegion === region &&
      nextCity === city &&
      nextJobType === jobType &&
      offset === 0
    ) {
      setReloadKey((value) => value + 1);
      return;
    }
    setSkill(nextSkill);
    setRegion(nextRegion);
    setCity(nextCity);
    setJobType(nextJobType);
    setOffset(0);
  }

  function onRegionChange(nextRegion: string) {
    const cityStillValid =
      city !== "" &&
      SWEDISH_MUNICIPALITIES.some(
        (item) => item.code === city && (nextRegion === "" || item.region === nextRegion),
      );
    applySearch({ region: nextRegion, city: cityStillValid ? city : "" });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applySearch({});
  }

  const rangeStart = ads.length === 0 ? 0 : offset + 1;
  const rangeEnd = offset + ads.length;
  const hasNext = total !== null && offset + PAGE_SIZE < total;
  const countLabel =
    total === null ? "Ads on Platsbanken" : `${total.toLocaleString("en-US")} ads on Platsbanken`;

  return (
    <section className="mx-auto w-full min-w-0 max-w-3xl" aria-labelledby="job-ads-heading">
      <h2 id="job-ads-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl">
        Job ads
      </h2>
      <p className="mt-1 text-sm text-white/50" aria-live="polite">
        {loading && total === null ? (
          <span className="inline-flex items-center gap-2 text-white/70">
            <Spinner className="h-3.5 w-3.5 text-accent" />
            Loading ads on Platsbanken…
          </span>
        ) : (
          countLabel
        )}
      </p>

      <form className="mt-5" onSubmit={onSubmit}>
        <label className="relative block">
          <span className="sr-only">Skill, title, or company</span>
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
          <input
            type="search"
            name="q"
            value={draftSkill}
            onChange={(event) => setDraftSkill(event.target.value)}
            placeholder="Search by title, skill or company..."
            autoComplete="off"
            className="w-full rounded-xl border border-white/10 bg-midnight-card/80 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-accent/50 focus:ring-2 focus:ring-accent/20"
          />
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <FilterSelect label="County" name="regions" value={region} onChange={onRegionChange}>
            <option value="">All regions</option>
            {SWEDISH_COUNTIES.map((county) => (
              <option key={county.code} value={county.code}>
                {county.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="City"
            name="municipality"
            value={city}
            onChange={(nextCity) => applySearch({ city: nextCity })}
          >
            <option value="">All cities</option>
            {cities.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Job type"
            name="jobType"
            value={jobType}
            onChange={(nextJobType) => applySearch({ jobType: nextJobType })}
          >
            <option value="">All types</option>
            {JOB_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </FilterSelect>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-w-[6.5rem] items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-midnight shadow-glow-yellow transition hover:bg-accent-bright disabled:cursor-wait disabled:opacity-80"
          >
            {loading ? (
              <>
                <Spinner className="h-4 w-4 text-midnight" />
                Searching…
              </>
            ) : (
              "Search"
            )}
          </button>
        </div>
      </form>

      {error ? (
        <p className="mt-6 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200" role="alert">
          {error}{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Try again
          </button>
        </p>
      ) : null}

      {loading && ads.length === 0 && !error ? (
        <JobSearchLoader message={skill ? `Finding “${skill}” on Platsbanken…` : "Loading job ads from Platsbanken…"} />
      ) : null}

      {loading && ads.length > 0 ? (
        <JobSearchLoader compact message="Updating results…" />
      ) : null}

      {!loading && !error && ads.length === 0 ? (
        <p className="mt-8 text-sm text-white/50">No ads match that search.</p>
      ) : null}

      {ads.length > 0 ? (
        <ul
          className={`mt-5 space-y-3 transition-opacity ${loading ? "pointer-events-none opacity-50" : ""}`}
          aria-busy={loading}
        >
          {ads.map((ad) => (
            <li key={ad.id}>
              <JobAdCard ad={ad} />
            </li>
          ))}
        </ul>
      ) : null}

      {total !== null && total > PAGE_SIZE ? (
        <nav className="mt-5 flex items-center justify-between gap-3" aria-label="Job ad pages">
          <button
            type="button"
            disabled={loading || offset === 0}
            onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <p className="text-sm text-white/50">
            Showing {rangeStart.toLocaleString("en-US")}–{rangeEnd.toLocaleString("en-US")}
          </p>
          <button
            type="button"
            disabled={loading || !hasNext}
            onClick={() => setOffset((value) => value + PAGE_SIZE)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      ) : null}
    </section>
  );
}

function JobAdCard({ ad }: { ad: JobAd }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isAdSavedInKanban(loadKanbanBoard(), ad.id));
  }, [ad.id]);

  const handleSave = () => {
    addJobAdToKanban(ad);
    setSaved(true);
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-midnight-card/70 p-4 transition hover:border-accent/40 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-white">
            {ad.url ? (
              <a
                href={ad.url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-accent"
              >
                {ad.headline}
              </a>
            ) : (
              ad.headline
            )}
          </h3>
          <p className="mt-1 text-sm text-white/70">
            {ad.employerName}
            {ad.city ? ` · ${ad.city}` : ""}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {ad.url ? (
            <a
              href={ad.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 transition hover:border-white/30 hover:text-white"
            >
              View ad ↗
            </a>
          ) : null}
          <button
            type="button"
            onClick={handleSave}
            disabled={saved}
            aria-label={saved ? "Job saved to Kanban" : "Save job to Kanban"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              saved
                ? "cursor-default border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : "bg-accent text-midnight shadow-glow-yellow hover:bg-accent-bright active:scale-95"
            }`}
          >
            <SaveKanbanButtonLabel saved={saved} />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/50">
        {ad.occupation ? <span>{ad.occupation}</span> : null}
        {ad.posted ? <span>· Posted {ad.posted}</span> : null}
        {ad.applyBy ? <span className="text-rose-400">· {ad.applyBy}</span> : null}
        {ad.salary ? <span>· {ad.salary}</span> : null}
      </div>
    </article>
  );
}


function FilterSelect({
  label,
  name,
  value,
  onChange,
  children,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="relative block min-w-[11rem] flex-1">
      <span className="sr-only">{label}</span>
      <select
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="scheme-dark w-full appearance-none rounded-xl border border-white/10 bg-midnight-card/80 py-3 pl-4 pr-10 text-sm font-medium text-white outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 [&>option]:bg-midnight-card [&>option]:text-white"
      >
        {children}
      </select>
      <Chevron />
    </label>
  );
}

function Chevron() {
  return (
    <svg
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

// function BuildingIcon() {
//   return (
//     <svg className="h-3.5 w-3.5 shrink-0 text-accent" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
//       <path
//         fillRule="evenodd"
//         d="M4 4a2 2 0 0 1 2-2h5.5A1.5 1.5 0 0 1 13 3.5V4h1a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4Zm2 .5h4V4H6v.5ZM8 8a.75.75 0 0 0 0 1.5h.5a.75.75 0 0 0 0-1.5H8Zm-.75 3.25a.75.75 0 0 1 .75-.75h.5a.75.75 0 0 1 0 1.5H8a.75.75 0 0 1-.75-.75ZM8 13a.75.75 0 0 0 0 1.5h.5a.75.75 0 0 0 0-1.5H8Zm3.25-4.25a.75.75 0 0 1 .75-.75H14a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1-.75-.75ZM12 10.5a.75.75 0 0 0 0 1.5h2a.75.75 0 0 0 0-1.5h-2Z"
//         clipRule="evenodd"
//       />
//     </svg>
//   );
// }

// function PinIcon() {
//   return (
//     <svg className="h-3.5 w-3.5 shrink-0 text-accent" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
//       <path
//         fillRule="evenodd"
//         d="M9.69 18.933a.75.75 0 0 1-.38 0C6.5 17.9 3 14.6 3 9.5a7 7 0 1 1 14 0c0 5.1-3.5 8.4-6.31 9.433ZM10 11.25a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z"
//         clipRule="evenodd"
//       />
//     </svg>
//   );
// }

// function ClockIcon() {
//   return (
//     <svg className="h-3.5 w-3.5 shrink-0 text-accent" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
//       <path
//         fillRule="evenodd"
//         d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-12.25a.75.75 0 0 0-1.5 0v4.5c0 .2.08.39.22.53l2.5 2.5a.75.75 0 1 0 1.06-1.06l-2.28-2.28V5.75Z"
//         clipRule="evenodd"
//       />
//     </svg>
//   );
// }
