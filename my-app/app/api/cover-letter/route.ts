import { generateCoverLetter, type CoverLetterJobContext } from "@/lib/cover-letter/groq-cover-letter";
import { readProfile } from "@/lib/cv/profile-store";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const userId = await currentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const profile = await readProfile(userId);
    if (!profile) {
      return NextResponse.json(
        { error: "Upload your CV on AI match or My CV before generating a cover letter." },
        { status: 400 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const job = parseJobContext(body);
    if (!job) {
      return NextResponse.json({ error: "Job company and title are required" }, { status: 400 });
    }

    const { data, error } = await generateCoverLetter(job, profile);
    if (!data) {
      return NextResponse.json({ error: error ?? "Generation failed" }, { status: 502 });
    }

    return NextResponse.json({ letter: data });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not generate cover letter";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function parseJobContext(body: unknown): CoverLetterJobContext | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  const company = typeof record.company === "string" ? record.company.trim() : "";
  const title = typeof record.title === "string" ? record.title.trim() : "";
  const summaryRaw = typeof record.summary === "string" ? record.summary.trim() : "";
  const headline = typeof record.headline === "string" ? record.headline.trim() : "";
  const summary = summaryRaw || headline;
  if (!company || !title || !summary) return null;

  return {
    company,
    title,
    summary,
    unit: typeof record.unit === "string" ? record.unit : undefined,
    location: typeof record.location === "string" ? record.location : undefined,
    salary: typeof record.salary === "string" ? record.salary : undefined,
    headline: headline || undefined,
    tags: Array.isArray(record.tags)
      ? record.tags.filter((item): item is string => typeof item === "string")
      : undefined,
  };
}

async function currentUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}