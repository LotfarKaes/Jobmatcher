# Supabase auth on Vercel (required dashboard steps)

Code sends users to `{SITE_URL}/auth/callback`. You must match these settings in the **Supabase project** used by Vercel env vars.

## 1. URL Configuration

**Authentication → URL Configuration**

| Field | Value |
|--------|--------|
| **Site URL** | `https://YOUR-APP.vercel.app` |
| **Redirect URLs** | `http://localhost:3000/auth/callback` |
| | `https://YOUR-APP.vercel.app/auth/callback` |
| | (optional) `https://YOUR-APP.vercel.app/**` |

Replace `YOUR-APP` with your real Vercel hostname.

## 2. Email (demo)

**Authentication → Providers → Email**

- For class demo: turn **off** “Confirm email”, **or**
- **Authentication → Users** → confirm test accounts manually.

## 3. Google

**Authentication → Providers → Google** — enabled with Client ID + Secret.

In **Google Cloud Console** → OAuth client → **Authorized redirect URIs**:

```text
https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback
```

(Project ref is in Supabase → Project Settings → General.)

## 4. Vercel environment variables

Same Supabase project as local:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` = `https://YOUR-APP.vercel.app` (recommended; stable production URL)

Redeploy after changing env vars.

## 5. Quick test

1. Register on Vercel → confirmation link should use `https://YOUR-APP.vercel.app`, not `localhost`.
2. Log in with email (or Google) → should land on `/dashboard`.