# 1-Click Cover Letter — how it works

This document explains the **cover letter** feature on **AI match** (`/dashboard/ai-match`): what the user sees, which files are involved, and how frontend and backend work together.

---

## What the user does

1. Sign in and **upload a CV** (AI match or My CV) so a profile exists.
2. Open **AI match** and pick a job card.
3. Click **1-Click Cover Letter** (or **View cover letter** if one is already saved in this browser).
4. A **full-screen modal** opens:
   - If a letter was saved before for this job → show it immediately.
   - Otherwise → show a loader, then ~**150 words in English**.
5. User can **Download PDF**, **Copy text**, or **Regenerate** (calls the API again).

Letters are cached in the browser under `localStorage` key `jobmatcher_cover_letters_v1` so the same job does not need a new API call every time.

---

## Big picture

```text
┌─────────────────────────────────────────────────────────────────┐
│  Browser (React)                                                │
│  JobMatchStrip → CoverLetterModal → download-pdf (pdf-lib)      │
│       │                              ▲                           │
│       │ POST /api/cover-letter       │ letter JSON               │
│       ▼                              │                           │
└───────┼──────────────────────────────┼───────────────────────────┘
        │                              │
        ▼                              │
┌──────────────────────────────────────┴──────────────────────────┐
│  Next.js server (App Router)                                      │
│  app/api/cover-letter/route.ts                                    │
│    → auth (Supabase session)                                        │
│    → readProfile(userId)                                            │
│    → generateCoverLetter(job, profile)                              │
│         → Groq JSON completion (lib/groq/json-completion.ts)       │
└───────────────────────────────────────────────────────────────────┘
```

---

## Frontend (step by step)

| Step | What happens | Main files |
|------|----------------|------------|
| 1 | AI match page renders a list of match cards. | `DashboardAiMatchView.tsx`, `JobMatchList.tsx` |
| 2 | Each row is a `JobMatchStrip` with job info, fit %, Save, and cover letter button. | `JobMatchStrip.tsx` |
| 3 | Click opens `CoverLetterModal` with `open={true}`. Modal is rendered with **`createPortal(..., document.body)`** so it is not clipped by the card’s `overflow-hidden`. | `CoverLetterModal.tsx` |
| 4 | On open, modal checks **`localStorage`** via `loadStoredCoverLetter(storageKey)`. | `lib/cover-letter/storage.ts` |
| 5a | **Cache hit** → show saved text, label “Saved locally”, no API call. | same |
| 5b | **Cache miss** → `fetch("/api/cover-letter", { method: "POST", body: job fields })`. | `CoverLetterModal.tsx` |
| 6 | While waiting, spinner in modal body; **footer buttons stay visible** (Download disabled until text exists). | `CoverLetterModal.tsx`, `JobSearchLoader.tsx` |
| 7 | On success, show letter in scrollable area; **save** to `localStorage`; fire `cover-letter-storage-updated` so the card button can show **Saved**. | `storage.ts`, `JobMatchStrip.tsx` |
| 8 | **Download PDF** runs only in the browser: dynamic import of `pdf-lib`, build A4 PDF, trigger download. | `lib/cover-letter/download-pdf.ts` |

**Storage key per job:** `job-{platsbankenId}` for live ads, or `match-{id}` for demo cards (`coverLetterKeyForMatch`).

---

## Backend (step by step)

| Step | What happens | Main files |
|------|----------------|------------|
| 1 | `POST /api/cover-letter` runs on the Node.js runtime (`maxDuration` 60s). | `app/api/cover-letter/route.ts` |
| 2 | Read Supabase session → require **logged-in user**. | `createClient()` in `lib/supabase/server.ts` |
| 3 | Load **CV profile** for that user (`skills`, `titles`, `city`, etc.). If missing → `400` with a friendly message. | `lib/cv/profile-store.ts` |
| 4 | Parse JSON body: `company`, `title`, `summary` (required); optional `unit`, `location`, `tags`, `headline`. | `route.ts` → `parseJobContext` |
| 5 | Call **`generateCoverLetter(job, profile)`**. | `lib/cover-letter/groq-cover-letter.ts` |
| 6 | Build two text blocks: **JOB** (company, role, fit summary from the card) and **CANDIDATE PROFILE** (from CV). | same |
| 7 | Send to **Groq** with a system prompt: ~140–160 words, **English only**, standard letter structure, JSON shape `{ "letter": "..." }`. | `lib/groq/json-completion.ts` |
| 8 | Validate response with **Zod** (`coverLetterSchema`). | `lib/schemas/cover-letter.ts` |
| 9 | Return `{ letter: "..." }` or an error (`401` / `400` / `502`). | `route.ts` |

**Secrets:** `GROQ_API_KEY` in `.env.local` / Vercel (same as CV parsing). Not exposed to the browser.

---

## Data used for the letter

| Source | Fields used |
|--------|-------------|
| **Match card** (client → API) | Company, job title, unit/occupation, location, salary, tags, `fit.summary`, `fit.headline` |
| **CV profile** (server only) | Skills, titles, languages, city, job type, file name |

We do **not** fetch the full Platsbanken ad HTML today; the letter is based on the **match card text** (especially the fit summary built when ads were ranked). A future improvement could pull full ad description from JobTech.

---

## Important files (cheat sheet)

```text
components/dashboard/JobMatchStrip.tsx      Button + modal host
components/dashboard/CoverLetterModal.tsx UI, fetch, cache, portal
components/dashboard/JobStripActions.tsx  CoverLetterActionButton
app/api/cover-letter/route.ts             HTTP API
lib/cover-letter/groq-cover-letter.ts       Prompt + Groq call
lib/cover-letter/storage.ts                localStorage cache
lib/cover-letter/download-pdf.ts          Client PDF (pdf-lib)
lib/schemas/cover-letter.ts                 Zod schema
```

---

## Requirements checklist

| Requirement | Where |
|-------------|--------|
| User signed in | Supabase session |
| CV profile exists | Upload on AI match / My CV → `/api/profile` |
| Groq configured | `GROQ_API_KEY` |
| PDF download | Browser only; no server PDF library |

---

## Related docs

- [CV_AI_MATCHING.md](./CV_AI_MATCHING.md) — how CV upload and AI match build the profile and scores  
- [README.md](../README.md) — env vars and project overview  