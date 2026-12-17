# Jobmatcher

Jobmatcher is a web app for job seekers in Sweden. You can search live ads on Platsbanken, see which roles fit your CV, track applications on a Kanban board, and practise interview questions — all in one place.

**Live demo:** [jobmatcher-puce.vercel.app](https://jobmatcher-puce.vercel.app) (when deployed)

**Team:** Lotfar Kaes, Gustav Jeppsson, Andreas Rimheden, Marina Silakova.

---

## What you get

| Area | What it does |
|------|----------------|
| **Job search** | Filter Platsbanken ads by skill, region, city, and job type. Save ads to your board. |
| **AI match** | Upload your CV; Groq builds a skills profile and we rank up to four live ads for fit. |
| **My CV** | Overview of your profile and saved jobs (with source: Job search or AI match). |
| **Kanban** | Drag cards through Saved → Applied → Interview → Offer → Rejected. |
| **Interview prep** | Short AI-generated Q&A for a saved role (Groq). |
| **Auth** | Email/password and Google sign-in via Supabase. Dashboard routes require login. |

---

## Where the code lives

All application code is in **`my-app/`** — one [Next.js](https://nextjs.org/) project (React UI + API routes). There is no separate backend repo.

| Doc | Who it’s for |
|-----|----------------|
| **[my-app/README.md](my-app/README.md)** | Developers: setup, env vars, APIs, deploy |
| **[my-app/GROUP_GUIDE.md](my-app/GROUP_GUIDE.md)** | Team / presentations: longer walkthrough |
| **[my-app/JOB_ADS.md](my-app/JOB_ADS.md)** | How job search and JobTech/Platsbanken work |
| **[my-app/supabase/AUTH_VERCEL.md](my-app/supabase/AUTH_VERCEL.md)** | Fix login and email links on Vercel |

---

## Quick start (local)

```powershell
cd my-app
npm install
copy .env.local.example .env.local
```

Fill in at least **`SUPABASE_URL`**, **`SUPABASE_ANON_KEY`**, and **`GROQ_API_KEY`** in `.env.local` (see [my-app/README.md](my-app/README.md)).

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Health check: [http://localhost:3000/api/health](http://localhost:3000/api/health).

---

## Tech at a glance

- **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind CSS**
- **Supabase** — authentication (sessions)
- **Groq** — CV parsing (`/api/profile`) and interview text
- **JobTech API** — Swedish job ads (Platsbanken data) via `/api/jobtech/search`
- **Vercel** — typical hosting (project root: `my-app`)

Saved Kanban jobs are stored in the **browser** (`localStorage`) today, not in Supabase, unless you wire the optional `/api/jobs` routes and database schema yourself.

---

## Deploy

1. Import the repo on **Vercel**, set **Root Directory** to **`my-app`**.
2. Add environment variables (same names as `.env.local.example`), including **`NEXT_PUBLIC_SITE_URL`** for production auth redirects.
3. Configure **Supabase** URL settings for your Vercel domain — see [my-app/supabase/AUTH_VERCEL.md](my-app/supabase/AUTH_VERCEL.md).

---

## Older files in this repo root

`index.html` and `style.css` are from an early static exercise. The real app is only under **`my-app/`**.