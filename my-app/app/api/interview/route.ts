import { generateInterviewQuestions } from "@/lib/interview/groq-interview";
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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const title = getString(body, "title");
    const company = getString(body, "company") || "Employer";
    const description = getString(body, "description");

    if (!title) {
      return NextResponse.json({ error: "Job title is required" }, { status: 400 });
    }

    const jobDescription =
      description ||
      `Role: ${title} at ${company}. Prepare realistic interview questions for this position.`;

    const { data, error } = await generateInterviewQuestions(title, jobDescription);
    if (!data) {
      return NextResponse.json({ error: error ?? "Generation failed" }, { status: 502 });
    }

    return NextResponse.json({ interview: data });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not generate interview questions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function getString(body: unknown, key: string): string {
  if (typeof body !== "object" || body === null) return "";
  const value = (body as Record<string, unknown>)[key];
  return typeof value === "string" ? value.trim() : "";
}

async function currentUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}