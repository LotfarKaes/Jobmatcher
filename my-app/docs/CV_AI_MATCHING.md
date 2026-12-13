# CV upload, PDF parsing, and AI matching (Groq + Platsbanken)

This document explains how the **AI match** page works end to end: what we built, what broke, how we fixed it, and how to run it locally. It is written for developers and non-developers who need to understand the system without reading every source file.

---

## 1. What the feature does

On **`/dashboard/ai-match`**, a signed-in user can:

1. Upload a **PDF or Word** CV.
2. The server **extracts text** from the file.
3. An **AI model (Groq)** turns that text into a structured profile (job titles, skills, city, search phrases).
4. The app searches **live Swedish job ads** (JobTech / Platsbanken) and shows up to **four ranked matches**.

There is **no separate “Submit” button**. Uploading the CV saves the profile and **automatically** loads matches.

> **Groq vs “Grok”**  
> The integration uses **[Groq](https://groq.com)** (`groq-sdk`) and models such as `openai/gpt-oss-120b`. That is **not** xAI **Grok**. Credentials go in `GROQ_API_KEY`, not a Grok key.

---

## 2. High-level architecture

```text
Browser                         Next.js server
────────                        ──────────────
Pick PDF/DOCX
  │
  ├─ readCvUpload() ──► plain text (client)
  │
  └─ POST /api/profile { file + text }
            │
            ├─ extractCvTextAsync()  ◄── legacy PDF/DOCX parser (no pdf-parse on server)
            ├─ pickCvText()          ◄── best of server vs browser text
            ├─ assembleCvProfile()   ◄── dictionary baseline + Groq JSON
            └─ writeProfile()        ◄── data/cv-profiles.json (per user id)

Page loads / after upload
  │
  └─ POST /api/match
            │
            ├─ readProfile()
            └─ rankAdsForProfile()   ◄── JobTech search + scoring
```

**Important:** The API key never goes to the browser. Groq runs **only** on the server inside `lib/cv/groq-profile.ts`.

---

## 3. Main files (map)

| Area | File | Role |
|------|------|------|
| UI | `components/dashboard/DashboardAiMatchView.tsx` | Upload button, loads `/api/match`, shows job list |
| UI | `components/dashboard/useStoredCv.tsx` | Upload flow, session storage, calls `/api/profile` |
| API | `app/api/profile/route.ts` | `GET` / `POST` / `DELETE` saved profile |
| API | `app/api/match/route.ts` | Live Platsbanken matches for saved profile |
| PDF/text | `lib/cv/extract-text.ts` | Sync PDF stream + DOCX XML extraction |
| PDF/text | `lib/cv/extract-text-async.ts` | Server extraction (Vercel-safe; browser text preferred) |
| AI | `lib/cv/groq-config.ts` | `GROQ_API_KEY`, model name, fallbacks |
| AI | `lib/cv/groq-profile.ts` | Groq chat → JSON profile |
| Profile | `lib/cv/assemble-profile.ts` | Merges dictionary + Groq result |
| Profile | `lib/cv/profile.ts` | Dictionary skills/titles, cities, types |
| Profile | `lib/cv/keywords.ts` | Fallback keywords if dictionary misses |
| Storage | `lib/cv/profile-store.ts` | JSON file per Supabase user id |
| Jobs | `lib/cv/rank-ads.ts` | JobTech queries + fit scoring |

---

## 4. Step-by-step procedure (what happens on upload)

### Step A — User selects a file

- Allowed: `.pdf`, `.doc`, `.docx` (max 8 MB).
- `useStoredCv` reads the file in the browser (`lib/dashboard/cv-file.ts`) and keeps a short text preview in `sessionStorage`.

### Step B — `POST /api/profile`

1. Decode base64 file on the server.
2. **Extract text (server)**  
   - DOCX: unzip `word/document.xml`.  
   - PDF: try **pdf-parse**; if weak, use custom stream/literal/hex parsing (`extract-text.ts`).
3. **Pick best text** — `pickCvText(serverText, clientText)` chooses whichever looks more useful.
4. If text is shorter than ~40 characters → **422** (cannot read CV; use text-based PDF or Word).
5. **Build profile** — `assembleCvProfile(text, fileName)`:
   - Always runs **dictionary** pass (`buildCvProfile`): fixed skill/title lists, Swedish cities, languages.
   - If `GROQ_API_KEY` is set → call Groq with compressed CV text → JSON fields.
   - On success: `parsedWith: "groq"`, fill `skills`, `titles`, `searchQueries`, city codes.
   - On Groq failure: keep dictionary/keyword fallback; may set `parseWarning`.
6. Save to `data/cv-profiles.json` under the logged-in user’s id.

### Step C — Auto match on the page

When `profile` exists in React state:

1. `POST /api/match` (no body).
2. Load saved profile; require at least one of: skills, titles, or `searchQueries`.
3. `rankAdsForProfile` searches Platsbanken with `searchQueries` or top skills, optionally filtered by municipality/region from the CV.
4. Return up to four scored job cards.

---

## 5. Problems we hit and how we fixed them

### Problem 1 — “CV saved but no skills / job titles” (422 on match)

**Cause:** Matching was refactored to use a **fixed dictionary** only. Many CVs (especially non-IT) did not contain exact dictionary words. The profile saved with empty `skills` and `titles`, so `/api/match` refused to run.

**Fix:**

- Added **keyword fallback** (`keywords.ts`) when dictionary finds nothing.
- Later added **Groq** as the primary way to understand CV text.
- Match API accepts `searchQueries` from Groq as well as skills/titles.

---

### Problem 2 — User saw IT jobs but CV was not IT

**Cause:** Two different things were confused:

1. **Demo cards** (`DASHBOARD_JOB_MATCHES` in `lib/dashboard/content.ts`) — fake Northwind/React jobs shown until live match works or on error.
2. **Wrong live search** — e.g. dictionary falsely matched **SQL** from noisy PDF bytes, so Platsbanken was searched for SQL jobs.

**Fix:**

- Hide demo cards when there is a match **error** (show empty state instead).
- When Groq succeeds, use **AI skills and `searchQueries`**, not polluted dictionary-only fields.
- If Groq fails and the only dictionary hit is lone **SQL** with no titles, drop that misleading skill.

---

### Problem 3 — Groq never seemed “connected” (`parsedWith: "dictionary"`)

**Causes:**

| Issue | Detail |
|--------|--------|
| Wrong env variable | Key was in `GEMINI_API_KEY`; code reads **`GROQ_API_KEY`**. |
| Spaces in `.env` | `GROQ_API_KEY= gsk_...` and `GROQ_CV_MODEL= openai/...` — fixed by trimming in code and cleaning `.env`. |
| No re-upload | Groq runs on **upload** only; old profile in `cv-profiles.json` stayed on disk until **Replace CV**. |
| Silent failures | Groq errors were caught and ignored; only dictionary result was saved. |

**Fix:**

- Document `GROQ_*` in `.env.local.example`.
- Return `groqError` from `/api/profile` and log in the browser console.
- Set `parsedWith: "groq"` when Groq JSON is valid.

---

### Problem 4 — Groq error: request too large (TPM 8000, requested ~9439)

**Cause:** Full PDF text (up to 16k characters) plus a long prompt exceeded the **free-tier tokens per minute** limit for `openai/gpt-oss-120b`.

**Fix:**

- **Compress** CV text before Groq: drop overlong tokens, keep words with letters, cap length (~2800 then ~1600 chars).
- **Shorter prompt** and `max_tokens: 700`.
- On “too large” errors, **retry** with smaller text.
- **Fallback models** that exist on the account: `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` (not deprecated Llama ids that returned 404).

---

### Problem 5 — `AbortError` in the browser console

**Cause:** React `useEffect` aborts the previous `/api/match` fetch when the profile updates or the component re-renders (Strict Mode in dev does this twice).

**Fix:** Treat `AbortError` as normal; do not show it as a user-facing match failure.

---

### Problem 6 — Long “Saved profile from …” subtitle on the page

**Cause:** UI showed full parsed skills, city, and model name under the heading.

**Fix:** When live matches are shown, **hide** that subtitle; keep heading + job cards + Replace CV.

---

## 6. Production (Vercel / live site)

**“Unexpected end of JSON input” on upload** usually means the server never returned JSON (crash, timeout, or **request too large**).

| Cause | Fix in this repo |
|--------|------------------|
| **Body &gt; ~4.5 MB** (base64 CV) | Browser sends **text only** when extraction ≥ 40 chars; max file **3 MB** when file is required |
| **Read-only disk** | Profiles use **Supabase** `cv_profiles` on Vercel; run `docs/supabase-cv-profiles.sql` |
| **Empty 502** | `/api/profile` wrapped in try/catch; client uses `readJsonResponse` |
| **Slow Groq/PDF** | `maxDuration = 60` on profile/match routes |

**Deploy checklist:**

1. Set `GROQ_API_KEY`, `GROQ_CV_MODEL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` in the host’s env.
2. Run **`docs/supabase-cv-profiles.sql`** in Supabase SQL Editor.
3. Redeploy.

---

## 7. Configuration (local)

Create or edit **`my-app/.env`** or **`my-app/.env.local`**:

```env
GROQ_API_KEY=gsk_your_key_here
GROQ_CV_MODEL=openai/gpt-oss-120b
```

Optional: use `openai/gpt-oss-20b` if the 120b model hits TPM limits often.

Also required for login (existing app setup):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
```

**After any env change:** stop and restart `npm run dev`.

**Security:** Never commit real keys. `.env` / `.env.local` are gitignored. Rotate keys if they were pasted in chat or screenshots.

---

## 8. How to verify it works

1. Sign in to the app.
2. Open **`/dashboard/ai-match`**.
3. Click **Upload your CV** / **Replace CV** and choose a file.
4. DevTools → **Network** → `profile` response should include:
   - `profile.parsedWith`: `"groq"` when AI worked
   - `skills`, `titles`, `searchQueries` filled for your sector
   - `groqError`: `null` on success
5. Job list should show **real** Platsbanken employers (not “Northwind” demo names).
6. On disk: `my-app/data/cv-profiles.json` updates for your user id.

To **clear** a saved profile: call `DELETE /api/profile` while signed in, or empty that user’s entry in `cv-profiles.json` (dev only).

---

## 9. Limitations (honest)

| Limitation | What it means |
|------------|----------------|
| **Scanned/image PDFs** | If you cannot copy text from the PDF in a PDF reader, extraction may fail or be empty. Groq cannot invent content that is not in the text. OCR or vision-PDF is **not** implemented yet. |
| **Free Groq TPM** | Large CVs need compression; very heavy PDFs may still need a smaller model (`gpt-oss-20b`). |
| **Not full LLM job ranking** | Groq structures the CV; **matching** is keyword search + rules against ad text, not a second LLM pass (older Gemini fit copy was removed in the dictionary-only phase). |
| **Per-user JSON store** | Profiles live in `data/cv-profiles.json`, not Supabase tables — fine for dev/small deploy; production may want a database. |
| **Settings page** | No UI to change API keys; use `.env` only. |

---

## 10. Evolution timeline (short)

1. **Original flow** — Client sent CV text to `/api/match`; keywords + optional Gemini for fit text.
2. **Dictionary-only refactor** — Saved profile via `/api/profile`; fixed skill lists; many CVs failed; demo IT cards confused users.
3. **Keywords + better PDF** — Fallback words, pdf-parse, client/server text merge.
4. **Groq integration** — Structured JSON profile + `searchQueries` for Platsbanken.
5. **Hardening** — TPM-safe compression, valid model fallbacks, remove misleading SQL-only profile, UI cleanup, DELETE profile, hide verbose subtitle.

---

## 11. Glossary

| Term | Meaning |
|------|---------|
| **Platsbanken / JobTech** | Swedish public job search API used for live ads |
| **Profile** | `CvProfile`: skills, titles, languages, city codes, `searchQueries` |
| **Dictionary parse** | `parsedWith: "dictionary"` — no successful Groq JSON |
| **AI profile** | `parsedWith: "groq"` — Groq returned usable JSON |
| **Demo matches** | Static IT-themed cards until upload + successful live match |

---

## 12. Who to ask / what to change next

**Improve non-text PDFs:** Add OCR or send PDF bytes to a vision-capable model (with size limits).

**Improve match quality:** Second Groq call to rerank ads, or embeddings — not in current code.

**Production:** Move `cv-profiles.json` to Supabase; add server-side logging for `groqError`; optional health route `GET /api/profile` flag `groqConfigured`.

For code changes, start in `assembleCvProfile` and `extractCvProfileWithGroq` — that is where upload quality is decided.