import { NextRequest, NextResponse } from "next/server";
import { jobTypeById } from "@/lib/jobtech/job-types";

const JOBTECH_SEARCH = "https://jobsearch.api.jobtechdev.se/search";

function readInt(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

/** County codes from `regions=01` or `regions=01,12`. */
function regionCodes(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((code) => code.trim())
    .filter((code) => /^\d{2}$/.test(code));
}

/** Municipality code from `municipality=0180`. */
function municipalityCode(value: string | null): string | null {
  const code = value?.trim() ?? "";
  return /^\d{4}$/.test(code) ? code : null;
}

/**
 * Browser calls `/api/jobtech/search?q=java&regions=01&municipality=0180&jobType=full-time`.
 * JobTech expects `region` and `municipality` (singular). A municipality is the
 * narrower place, and sending both makes JobTech keep the county and drop the
 * city, so a chosen city is sent on its own. No API key.
 */
export async function GET(request: NextRequest) {
  const incoming = request.nextUrl.searchParams;
  const q = incoming.get("q")?.trim().slice(0, 200) ?? "";
  const municipality = municipalityCode(incoming.get("municipality"));
  const regions = municipality ? [] : regionCodes(incoming.get("regions"));
  const jobType = jobTypeById(incoming.get("jobType"));
  const limit = readInt(incoming.get("limit"), 20, 1, 100);
  const offset = readInt(incoming.get("offset"), 0, 0, 10_000);

  const upstream = new URL(JOBTECH_SEARCH);
  if (q) upstream.searchParams.set("q", q);
  for (const code of regions) upstream.searchParams.append("region", code);
  if (municipality) upstream.searchParams.append("municipality", municipality);
  if (jobType) upstream.searchParams.append(jobType.field, jobType.code);
  upstream.searchParams.set("limit", String(limit));
  upstream.searchParams.set("offset", String(offset));

  try {
    const response = await fetch(upstream, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "JobTech search failed" }, { status: 502 });
    }

    const data: unknown = await response.json();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "JobTech search is unavailable" }, { status: 502 });
  }
}
