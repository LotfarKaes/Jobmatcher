import { NextResponse } from "next/server";
import { profileCanMatch } from "@/lib/cv/assemble-profile";
import { matchFromScore, rankAdsForProfile } from "@/lib/cv/rank-ads";
import { readProfile } from "@/lib/cv/profile-store";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Live Platsbanken matches for the signed-in user's saved CV profile. */
export async function POST() {
  try {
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
      return NextResponse.json({ matches: [], profile: null });
    }
    if (!profileCanMatch(profile)) {
      return NextResponse.json({ matches: [], profile });
    }

    const ranked = await rankAdsForProfile(profile);
    return NextResponse.json({
      profile,
      matches: ranked.map(matchFromScore),
    });
  } catch {
    return NextResponse.json({ matches: [], profile: null }, { status: 200 });
  }
}
