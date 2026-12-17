# Jobmatcher — developer guide

One **Next.js** app serves the marketing site, logged-in dashboard, and HTTP APIs. This document is the main entry point for anyone cloning the repo.

**More detail elsewhere**

- [GROUP_GUIDE.md](./GROUP_GUIDE.md) — presentation-style explanation for the team  
- [JOB_ADS.md](./JOB_ADS.md) — job search, filters, and Platsbanken data  
- [supabase/AUTH_VERCEL.md](./supabase/AUTH_VERCEL.md) — production login, Google OAuth, and confirmation emails  
- [docs/COVER_LETTER.md](./docs/COVER_LETTER.md) — 1-Click Cover Letter (frontend, API, Groq, PDF, localStorage)  

---

## What Jobmatcher does

Jobmatcher helps you go from “browsing ads” to “organised applications”:

1. **Search** real Swedish job ads (Platsbanken via JobTech).
2. **Match** your CV to live ads with Groq-powered skill extraction and scoring.
3. **Save** interesting roles to a Kanban board and see them on **My CV**.
4. **Prepare** with short interview Q&A tied to a saved card.

The dashboard (`/dashboard/*`) is protected: you must sign in with Supabase first.

---

## Main features and routes

| Feature | Route | Notes |
|---------|--------|--------|
| Home | `/` | Marketing landing page |
| Register / Log in | `/register`, `/login` | Email or Google; callback `/auth/callback` |
| Job search | `/dashboard` | Live ads via `GET /api/jobtech/search`; loaders while fetching |
| AI match | `/dashboard/ai-match` | Upload CV → `POST /api/profile` + `POST /api/match`; Save → Kanban |
| My CV | `/dashboard/cv` | Profile summary + saved jobs list |
| Kanban | `/dashboard/kanban` | Pipeline columns; data in `localStorage` |
| Interview | `/dashboard/interview`, `/dashboard/interviewprep/[id]` | Groq Q&A (two questions per session) |
| Settings | `/dashboard/settings` | Settings placeholder |
| CV upload (standalone) | `/uploadcv` | Parse/test CV flow |

**Save sources:** Jobs saved from search are labelled **Job search**; from AI match cards, **AI match** (shown on Kanban badges and My CV).

---

## How it fits together

```
Browser (React)
    │
    ▼
Next.js (app/ pages + app/api/* routes)
    │
    ├── Supabase Auth ────────── login, Google OAuth, sessions (cookies)
    ├── Groq ─────────────────── CV profile (/api/profile), interview text
    ├── JobTech search API ───── Platsbanken ads (/api/jobtech/search)
    └── Browser localStorage ─── Kanban board (jobmatcher_kanban_board_v1)
```

**Typical AI match flow**

1. User uploads a CV (text or file) on AI match or My CV.
2. Server normalises text and calls Groq to build a structured profile for the logged-in user (saved per user id).
3. `POST /api/match` searches JobTech using profile skills/title and ranks ads.
4. User clicks **Save** on a match card → `addJobMatchToKanban()` → **Saved** column + My CV list.

**Typical job search save**

1. User searches on `/dashboard`.
2. **Save to Kanban** on an ad card → `addJobAdToKanban()` with source **Job search**.

---

## Prerequisites

- **Node.js** 20+ (LTS recommended)
- **npm**
- A **Supabase** project (Auth)
- A **Groq** API key for CV and interview features ([console.groq.com](https://console.groq.com))

---

## Local setup

```powershell
cd my-app
npm install
copy .env.local.example .env.local
```

Edit **`.env.local`** (never commit it). Minimum for a working demo:

| Variable | Required | Purpose |
|----------|----------|---------|
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Public anon key (RLS applies) |
| `GROQ_API_KEY` | Yes* | CV profile + interview (*AI match/upload CV) |
| `GROQ_CV_MODEL` | No | Defaults in code; override if needed |
| `NEXT_PUBLIC_SITE_URL` | No locally | Production canonical URL for auth redirects |
| `GEMINI_API_KEY` | No | Legacy optional route `/api/gemini` only |

`next.config.ts` exposes `SUPABASE_*` to the browser so you do **not** need duplicate `NEXT_PUBLIC_SUPABASE_*` lines unless you prefer them.

Start the dev server:

```powershell
npm run dev
```

- App: [http://localhost:3000](http://localhost:3000)  
- Health: [http://localhost:3000/api/health](http://localhost:3000/api/health)  

**Scripts:** `npm run build`, `npm start`, `npm run lint`, `npm run test`, `npm run typecheck`.

---

## Authentication (local and production)

- **Email:** `POST /api/auth/register`, `POST /api/auth/login`
- **Google:** client `signInWithOAuth` → `/auth/callback` exchanges the code for a session
- **Middleware** refreshes the session and redirects guests away from `/dashboard/*`

For **Vercel**, you must set **`NEXT_PUBLIC_SITE_URL`** (e.g. `https://jobmatcher-puce.vercel.app`) and configure **Supabase → Authentication → URL Configuration** (Site URL + Redirect URLs). Otherwise confirmation emails and Google may still point at `localhost`. Full checklist: [supabase/AUTH_VERCEL.md](./supabase/AUTH_VERCEL.md).

---

## Data storage (important)

| Data | Where it lives today |
|------|----------------------|
| Login session | Supabase Auth (cookies) |
| CV profile (server) | Supabase `cv_profiles` table if you created it; else JSON file (`data/cv-profiles.json` locally, `/tmp` on Vercel) |
| Kanban board | Browser **`localStorage`** key `jobmatcher_kanban_board_v1` |
| Optional jobs DB | `supabase/jobs.sql` + `/api/jobs*` (not required for the Kanban UI) |

Each browser profile has its own Kanban. Clearing site data removes saved cards.

---

## API overview

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Liveness check |
| POST | `/api/auth/register` | Sign up |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET / POST | `/api/profile` | Read / save CV profile (Groq) |
| POST | `/api/match` | Rank live ads for current profile |
| GET | `/api/jobtech/search` | Platsbanken search (query params) |
| GET / POST | `/api/items` | Demo job applications table in Supabase |
| POST | `/api/gemini` | Optional Gemini text (legacy) |
| GET / POST | `/api/jobs` | Optional Supabase jobs CRUD |
| GET | `/api/jobs/search` | Optional search helper |
| POST | `/api/jobs/import` | Import ad from Platsbanken URL |

---

## Project structure (short)

```
my-app/
  app/                    Pages and API route handlers
    dashboard/            Job search, AI match, CV, Kanban, interview
    api/                  profile, match, jobtech, auth, …
    auth/callback/        OAuth return URL
  components/             UI (dashboard, forms, home)
  lib/
    cv/                   Parsing, Groq profile, matching
    dashboard/            Kanban content + localStorage
    jobtech/              Ads, counties, municipalities
    supabase/             Auth clients + middleware
    app-origin.ts         Production URL for email/OAuth redirects
  data/cv-profiles.json   Local file fallback for CV profiles
  supabase/               SQL + AUTH_VERCEL.md
```

---

## Deploy on Vercel

1. Push to GitHub.
2. **New Project** → import repo → **Root Directory:** `my-app`
3. **Environment variables** (Production):
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`
   - `GROQ_API_KEY`
   - `NEXT_PUBLIC_SITE_URL` = your `https://….vercel.app` URL (no trailing slash)
4. Deploy, then complete [supabase/AUTH_VERCEL.md](./supabase/AUTH_VERCEL.md).
5. Redeploy after changing env vars.

---

## Common issues

| Symptom | What to check |
|---------|----------------|
| 503 / Supabase not configured | `.env.local` or Vercel env vars |
| Dashboard redirects to login | Expected when logged out; check Supabase keys |
| AI match / upload fails | `GROQ_API_KEY` set; restart dev server |
| Email link goes to localhost | Supabase Site URL + Redirect URLs + `NEXT_PUBLIC_SITE_URL` on Vercel |
| Kanban empty on another device | Data is per-browser `localStorage`, not cloud |
| No job search results | JobTech API/network; try a broader search |

---

## Team

Lotfar Kaes, Gustav Jeppsson, Andreas Rimheden, Marina Silakova.

---

## Summary

- **One Next.js app** in `my-app/` — UI and API together.  
- **Groq** powers CV understanding and interview text; **JobTech** supplies ads; **Supabase** handles auth.  
- **Kanban** is client-side storage today — save from job search or AI match.  
- Read **GROUP_GUIDE.md** and **JOB_ADS.md** when you need a deeper narrative for reviews or demos.