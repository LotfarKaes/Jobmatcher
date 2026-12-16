# Job ads page — beginner guide

This page is the **Job search** screen inside the dashboard. After you log in, it is the first thing you see.

It loads **real job ads** from Platsbanken (Sweden’s public job bank) and lets you narrow them with three dropdowns:

- **All regions** — a county, such as Skåne or Stockholm
- **All cities** — a municipality, such as Malmö or Göteborg
- **All types** — full-time, part-time, summer job, regular employment, and the other forms Platsbanken uses

This guide explains the page in plain language: which tools we use, which file does what, how a click becomes a list of jobs, and how each dropdown is built.

---

## 1. The three tools, in one sentence each

We did **not** build three separate apps. One project uses all three:

| Tool | What it is | Where you see it on this page |
|------|------------|-------------------------------|
| **TypeScript** | JavaScript with types. A type is a label that says “this value is text” or “this value is a job card”. The editor can warn you before the page breaks. | Every `.ts` and `.tsx` file |
| **React** | A library for building the screen out of small pieces called **components**. React remembers what the user typed and redraws the screen when that memory changes. | The search box, the three dropdowns, and each job card |
| **Next.js** | The framework around React. It serves the website **and** a small server route in the same project. The browser never calls Platsbanken directly. It calls our Next.js route, and that route calls Platsbanken. | `app/dashboard/page.tsx` (the page) and `app/api/jobtech/search/route.ts` (the server route) |

A file named `.tsx` is TypeScript that also contains the HTML-like markup React uses. That markup is called **JSX**.

**Tailwind** is only styling. Class names such as `rounded-xl` and `bg-white` set the look. They do not fetch data.

---

## 2. What you see

The screen has five parts, from top to bottom:

1. A heading, **Job ads**, and a count such as `39,391 ads on Platsbanken`.
2. A search box. Placeholder: “Search by title, skill or company...”
3. Three dropdowns and a **Search** button.
4. A list of job cards. Each card shows the title, a coloured occupation label, the employer, the place, how recent the ad is, and the salary type when the ad has one.
5. **Previous** and **Next** when there are more than 20 ads.

Clicking a card opens the original ad on arbetsformedlingen.se in a new tab. If an ad has no link, the card is plain text and cannot be opened.

While the first load is running, three grey pulsing boxes stand in for the cards. If the request fails, a red message appears with **Try again**.

---

## 3. Which file does what

```
my-app/
  app/dashboard/page.tsx
      The address /dashboard. Runs on the server.
      Checks that you are logged in. If not, sends you to /login.
      Then draws DashboardApp.

  components/dashboard/DashboardApp.tsx
      The dashboard shell (sidebar + main area).
      When the menu is "Job search", it shows DashboardJobSearchView.

  components/dashboard/DashboardJobSearchView.tsx
      The whole Job ads screen. This is the React component.
      It remembers the filters, asks our API for ads, and draws the cards.

  app/api/jobtech/search/route.ts
      Our server route. The browser calls
      /api/jobtech/search?...
      This file calls Platsbanken and returns the JSON.

  lib/jobtech/counties.ts
      The 21 regions in the first dropdown.

  lib/jobtech/municipalities.ts
      The 290 cities in the second dropdown.
      Each city also remembers which region it belongs to.

  lib/jobtech/job-types.ts
      The job types in the third dropdown,
      and the Platsbanken code for each one.

  lib/jobtech/ads.ts
      Turns one raw Platsbanken ad into the small object a card needs.
```

`DashboardJobSearchView.tsx` starts with `"use client"`. That line means: this component runs **in the browser**. It has to, because typing, choosing a dropdown, and clicking Next are things the user does on their own computer. React state only updates there.

`app/dashboard/page.tsx` does **not** say `"use client"`. Next.js runs it on the **server** first. That is the right place to check the login, because the browser cannot be trusted to decide who is signed in.

---

## 4. The trip one search takes

Nothing on the card list is stored in our database. Every visit asks Platsbanken again.

```
You choose filters in the browser
        |
        v
React (DashboardJobSearchView)
  builds a link like
  /api/jobtech/search?q=java&regions=12&jobType=part-time&limit=20&offset=0
        |
        v
Next.js route (app/api/jobtech/search/route.ts)
  checks the values, then calls
  https://jobsearch.api.jobtechdev.se/search?...
        |
        v
JobTech / Platsbanken
  returns JSON: a total count and a list called "hits"
        |
        v
The route sends that JSON back to the browser
        |
        v
mapJobTechHits() in lib/jobtech/ads.ts
  keeps only the fields a card shows
        |
        v
React draws one JobAdCard per ad
```

Platsbanken’s API is public. We do not send an API key.

We still put our own route in the middle. The browser talks only to our site. The route also rejects values that are not real codes, so a bad query never gets forwarded.

---

## 5. How React remembers the form

React **state** is the page’s memory. `useState` creates one piece of memory. When it changes, React draws the screen again.

| Memory | Starts as | What it means |
|--------|-----------|----------------|
| `draftSkill` | `""` | The text currently in the search box. Changes on every keystroke. Does not search by itself. |
| `skill` | `""` | The text we actually searched for. Updated when you press Search or change a dropdown. |
| `region` | `""` | County code. Empty means **All regions**. |
| `city` | `""` | Municipality code. Empty means **All cities**. |
| `jobType` | `""` | A short id such as `part-time`. Empty means **All types**. |
| `offset` | `0` | How many ads to skip. `0` is page 1, `20` is page 2. |
| `ads` | `[]` | The cards on the screen right now. |
| `total` | `null` | How many ads match in total. `null` means we do not know yet. |
| `loading` | `true` | A request is in progress. |
| `error` | `null` | The error message, or nothing. |

There are two copies of the search text on purpose. The box can change while you type (`draftSkill`) without firing a new request on every letter. The request uses `skill`, which updates only when a search is applied.

`useEffect` is the React hook that runs **after** the screen is drawn, when `skill`, `region`, `city`, `jobType`, `offset`, or `reloadKey` changes. That function is what calls `/api/jobtech/search`.

If you change a filter while an older request is still running, the effect **cancels** the older request. Otherwise a slow answer could arrive late and overwrite the newer results.

---

## 6. All regions

**What you see:** a dropdown. The first option is **All regions**. Under it are Sweden’s 21 counties: Stockholm, Uppsala, Södermanland, and so on.

**Where the list comes from:** `lib/jobtech/counties.ts`. It is a fixed list in the project, not something we download on every page load. County borders do not change from one search to the next, so a file is enough.

Each row has a **code** and a **name**:

| Code | Name on the dropdown |
|------|----------------------|
| `01` | Stockholm |
| `12` | Skåne |
| `14` | Västra Götaland |

The code is what Platsbanken understands. The name is what we show.

**What happens when you pick one:** the dropdown calls `onRegionChange` immediately. You do not have to press Search. React saves the code, sets the page back to the first page, and `useEffect` requests ads again.

The browser sends `regions=12`. Our route checks that the value is exactly two digits, then asks Platsbanken for `region=12`. (Their parameter name is singular. Ours is plural so we can pass more than one code later, written as `01,12`.)

**All regions** sends no region parameter. Platsbanken then returns ads from the whole country.

---

## 7. All cities

**What you see:** a dropdown. The first option is **All cities**. The rest are Sweden’s 290 municipalities, in Swedish alphabetical order: Ale, Alingsås, Alvesta, … Övertorneå.

On this page, “city” means **municipality** (kommun). That is the place level Platsbanken can filter on. Many ads leave the street-level city field empty and put the municipality name there instead. The card uses that name as the place.

**Where the list comes from:** `lib/jobtech/municipalities.ts`. Each row has three fields:

```ts
{ code: "1280", name: "Malmö", region: "12" }
```

- `code` is the official 4-digit municipality code. Platsbanken accepts it as `municipality`.
- `name` is the label in the dropdown.
- `region` is the county code from the first two digits (`12` means Skåne). We use it only to shorten the dropdown. We do not send it as a second filter when a city is already chosen.

**The list follows the region.** `useMemo` builds the city options from the current region:

- **All regions** selected → all 290 cities.
- **Skåne** selected → only cities whose `region` is `"12"` (Malmö, Lund, Helsingborg, …).

If you already picked Malmö and then switch the region to a county Malmö is not in, the city is cleared and the search uses the new region only. Switching back to **All regions** keeps the city, because Malmö is still in the full list.

**A chosen city replaces the region in the request.** If both were sent, Platsbanken keeps the county and ignores the city, so “Malmö” would quietly become “all of Skåne”. The browser therefore sends `municipality=1280` and leaves `regions` out. Our route does the same check again: if `municipality` is present, it does not forward `region`.

**All cities** sends no municipality parameter. If a region is selected, that region is sent instead.

---

## 8. All types

**What you see:** a dropdown. The first option is **All types**. The other options are the categories Platsbanken actually stores on ads:

| What you pick | Short id we send | What it means on Platsbanken |
|---------------|------------------|------------------------------|
| Full-time | `full-time` | Working hours: heltid |
| Part-time | `part-time` | Working hours: deltid |
| Regular employment | `regular` | Employment form: vanlig anställning |
| Summer job | `summer` | Employment form: sommarjobb / feriejobb |
| Fixed-term | `fixed-term` | Employment form: tidsbegränsad anställning |
| Substitute | `substitute` | Employment form: vikariat |
| On-call | `on-call` | Employment form: behovsanställning |

Full-time and part-time are **how many hours** the job is. The other rows are **what kind of contract** it is. Platsbanken keeps those as two different fields, so they cannot be mixed into one code. The dropdown still looks like one list. The server decides which field to send.

**Where the list comes from:** `lib/jobtech/job-types.ts`. Each row stores the English name, our short id, the Platsbanken field name, and the taxonomy code:

```ts
{ id: "part-time", name: "Part-time", field: "worktime-extent", code: "947z_JGS_Uk2" }
{ id: "summer", name: "Summer job", field: "employment-type", code: "Jh8f_q9J_pbJ" }
```

The taxonomy codes come from Arbetsförmedlingen’s public taxonomy. They are the ids Platsbanken expects. We do not show those codes in the dropdown.

**What the browser sends:** `jobType=part-time`. It never sends the long taxonomy code.

**What the route does:** `jobTypeById("part-time")` finds that row and adds `worktime-extent=947z_JGS_Uk2` to the Platsbanken URL. For a summer job it adds `employment-type=Jh8f_q9J_pbJ` instead.

**All types** sends no `jobType`. An unknown id is ignored, so the search stays “all types” rather than failing.

Changing the type searches immediately and returns to page 1, same as the other two dropdowns.

The cards do not print “Full-time” or “Summer job” on themselves. The type filter changes **which ads come back**. The card still shows title, occupation, employer, place, date, and salary type.

---

## 9. How the three filters work together

`applySearch` is the one function that commits a search. Dropdowns call it at once. The Search button calls it for the text in the box.

It always keeps the filters you did not change. Picking a city does not wipe the type. Picking a type does not wipe the city.

Then the effect builds the query:

1. Always send `q` (the skill or title; empty is allowed), `limit=20`, and `offset`.
2. If a city is chosen, send `municipality`. Do not send `regions`.
3. Otherwise, if a region is chosen, send `regions`.
4. If a type is chosen, send `jobType`.

Examples:

| You picked | Request the browser makes |
|------------|---------------------------|
| Nothing | `/api/jobtech/search?q=&limit=20&offset=0` |
| Skåne | `...&regions=12` |
| Malmö | `...&municipality=1280` |
| Part-time | `...&jobType=part-time` |
| Skåne + part-time + the word “kock” | `...&q=kock&regions=12&jobType=part-time` |
| Malmö + summer job | `...&municipality=1280&jobType=summer` |

Page 2 uses the same filters with `offset=20`.

---

## 10. How one ad becomes a card

Platsbanken returns a large JSON object per ad. The card needs only a few fields. `mapJobTechHit` in `lib/jobtech/ads.ts` copies those and gives them simple names.

| On the card | Taken from the ad |
|-------------|-------------------|
| Title | `headline` |
| Occupation badge | `occupation_field`, or `occupation` if the field is missing. The Swedish word “Övrigt” is shown as “Other”. |
| Employer | `employer.name`, then `employer.workplace`, then “Unknown employer” |
| Place | `workplace_address.municipality`, then `city`, then `region`, then “Sweden” |
| Date | `publication_date`, rewritten as Today, Yesterday, “3 days ago”, or a short date |
| Salary line | `salary_type.label`. Three common Swedish phrases are translated to English. Other labels are shown as they arrived. |
| Link | `webpage_url` |

If an ad has no id or no title, it is skipped. A broken item cannot become a card.

`JobAdCard` is a small React component at the bottom of `DashboardJobSearchView.tsx`. The list is:

```tsx
{ads.map((ad) => (
  <li key={ad.id}>
    <JobAdCard ad={ad} />
  </li>
))}
```

`key={ad.id}` tells React which card is which when the list changes. `ad` is a **prop**: data passed into the component. The card does not fetch anything itself.

---

## 11. Pages, loading, and errors

Platsbanken can return tens of thousands of ads. We ask for **20 at a time**.

- **Next** adds 20 to `offset`.
- **Previous** subtracts 20, and never goes below 0.
- The line “Showing 21–40” is `offset + 1` through `offset + how many cards came back`.
- Next is disabled when `offset + 20` is already past the total.

The total comes from `total.value` in the JSON. The heading uses that number, formatted with commas.

**Loading.** On the first visit, `ads` is empty and `loading` is true, so you see the grey placeholders. On later searches, the old cards stay on screen at reduced opacity until the new list arrives. That avoids a blank flash.

**Errors.** If our route or Platsbanken fails, the list is cleared and the red message shows the error text. **Try again** bumps `reloadKey`, which makes `useEffect` run the same search once more.

**Empty.** If the request succeeds and the list is empty, the page says “No ads match that search.”

---

## 12. What the server route checks

`app/api/jobtech/search/route.ts` exports `GET`. Next.js turns that function into the URL `/api/jobtech/search`.

Before it calls Platsbanken it cleans the query:

| Incoming value | Rule |
|----------------|------|
| `q` | Trimmed, cut at 200 characters |
| `regions` | Only two-digit codes, for example `01` or `01,12` |
| `municipality` | Only a four-digit code, for example `0180`. If this is set, regions are dropped. |
| `jobType` | Only an id that exists in `JOB_TYPES` |
| `limit` | A whole number from 1 to 100. The page always sends 20. |
| `offset` | A whole number from 0 to 10,000 |

The route then fetches Platsbanken with `cache: "no-store"`, so Next.js does not reuse an old answer. The response we send back also says `Cache-Control: no-store`.

If Platsbanken answers with an error, we return HTTP 502 and `{ "error": "JobTech search failed" }`. If the network fails, the message is `JobTech search is unavailable`. The page shows that text.

---

## 13. A short example, end to end

You open **Job search**, leave the search box empty, choose **Västra Götaland**, then **Göteborg**, then **Summer job**.

1. The region dropdown saves `region = "14"`. The city list shrinks to municipalities in Västra Götaland.
2. The city dropdown saves `city = "1480"`. Because a city is set, the region code is not sent.
3. The type dropdown saves `jobType = "summer"`.
4. `offset` goes back to `0`.
5. The browser requests `/api/jobtech/search?q=&municipality=1480&jobType=summer&limit=20&offset=0`.
6. The route calls `https://jobsearch.api.jobtechdev.se/search?municipality=1480&employment-type=Jh8f_q9J_pbJ&limit=20&offset=0`.
7. Platsbanken returns summer-job ads whose workplace municipality is Göteborg.
8. `mapJobTechHits` builds the card objects.
9. React replaces the list. The count line shows how many ads matched. Each card’s place line says the municipality on that ad.

---

## 14. Words used on this page

| Word | Meaning here |
|------|----------------|
| Component | A function that returns a piece of the screen. `DashboardJobSearchView` and `JobAdCard` are components. |
| Prop | An input to a component, such as `ad={ad}`. |
| State | Memory that, when changed, redraws the component. |
| Hook | A React function whose name starts with `use`, such as `useState` and `useEffect`. |
| Effect | Code that runs because state changed. Here, the effect loads ads. |
| Client component | A component with `"use client"` at the top. It runs in the browser. |
| Server component | A component without that line. Next.js runs it on the server. `app/dashboard/page.tsx` is one. |
| Route handler | A server function Next.js exposes as an API URL. `GET` in `route.ts` is the handler. |
| JSON | The text format Platsbanken uses to send ads. |
| Taxonomy | Platsbanken’s official list of categories and their codes. |
| Municipality | The Swedish kommun. This page calls it a city in the dropdown. |
| County / region | The Swedish län. This page calls it a region in the dropdown. |
