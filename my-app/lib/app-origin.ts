/**
 * Canonical app origin for auth redirects (email confirm, OAuth).
 * Set NEXT_PUBLIC_SITE_URL on Vercel to your production URL (e.g. https://jobmatcher-puce.vercel.app).
 */
export function getAppOriginFromEnv(): string | null {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${host}`;
  }

  return null;
}

/** Server routes — prefer env, else the incoming request origin. */
export function getAppOrigin(request: Request): string {
  return getAppOriginFromEnv() ?? new URL(request.url).origin;
}

/** Browser — prefer NEXT_PUBLIC_SITE_URL, else current page origin. */
export function getClientAppOrigin(): string {
  if (typeof window === "undefined") {
    return getAppOriginFromEnv() ?? "";
  }

  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (fromEnv) {
    return fromEnv;
  }

  return window.location.origin;
}

export function authCallbackUrl(origin: string, nextPath = "/dashboard"): string {
  const safeNext =
    nextPath.startsWith("/dashboard") && !nextPath.startsWith("//") ? nextPath : "/dashboard";
  return `${origin.replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent(safeNext)}`;
}