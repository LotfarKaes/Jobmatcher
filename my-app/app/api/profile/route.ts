import { NextResponse } from "next/server";
import { deleteProfile, readProfile } from "@/lib/cv/profile-store";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const profile = await readProfile(userId);
    return NextResponse.json({ profile: profile ?? null });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not load CV profile";
    return NextResponse.json({ error: message, profile: null }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const { handlePostProfile } = await import("@/lib/cv/post-profile");
    return await handlePostProfile(request, userId);
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not save the CV profile";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    await deleteProfile(userId);
    return NextResponse.json({ ok: true });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not delete CV profile";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function currentUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}