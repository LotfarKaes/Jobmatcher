import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/** Google (and other OAuth) providers return here after the user approves. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/dashboard";
  const next =
    rawNext.startsWith("/dashboard") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }

    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("error", "auth_callback_failed");
    if (error.message) {
      loginUrl.searchParams.set("auth_error", error.message.slice(0, 200));
    }
    return NextResponse.redirect(loginUrl.toString());
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}