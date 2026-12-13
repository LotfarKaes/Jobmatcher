import { NextResponse } from "next/server";
import { profileCanMatch } from "@/lib/cv/assemble-profile";
import { matchFromScore, rankAdsForProfile } from "@/lib/cv/rank-ads";
import { readProfile } from "@/lib/cv/profile-store";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Live Platsbanken matches for the signed-in user's saved CV profile. */
export async function POST() {
  let userId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  } catch {
    userId = null;
  }
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const profile = await readProfile(userId);
  if (!profile) {
    return NextResponse.json({ error: "Upload a CV to build your profile" }, { status: 404 });
  }
  if (!profileCanMatch(profile)) {
    return NextResponse.json(
      {
        error:
          "The CV was saved, but no skills or job titles were recognized. Upload a text-based PDF or Word file, or replace the CV to refresh your profile.",
        profile,
      },
      { status: 422 },
    );
  }

  try {
    const ranked = await rankAdsForProfile(profile);
    return NextResponse.json({
      profile,
      matches: ranked.map(matchFromScore),
    });
  } catch {
    return NextResponse.json({ error: "Job ads are unavailable right now." }, { status: 502 });
  }
}
