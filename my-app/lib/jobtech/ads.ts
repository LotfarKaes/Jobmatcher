/** Card fields taken from a JobTech search hit. */

export type JobAd = {
  id: string;
  headline: string;
  employerName: string;
  city: string;
  occupation: string;
  salary: string;
  posted: string;
  url: string | null;
  /** Human-readable last application date from JobTech `application_deadline`. */
  applyBy: string | null;
};

const SALARY_EN: Record<string, string> = {
  "Fast månads- vecko- eller timlön": "Fixed monthly, weekly or hourly salary",
  "Fast och rörlig lön": "Fixed and variable salary",
  "Rörlig lön": "Variable salary",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readLabel(value: unknown): string {
  if (!isRecord(value)) return "";
  return readString(value.label);
}

/** Calendar-day label: Today, Yesterday, or a short date. */
export function postedLabel(iso: string, now = new Date()): string {
  if (!iso) return "";
  const published = new Date(iso);
  if (Number.isNaN(published.getTime())) return "";

  const dayStart = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((dayStart(now) - dayStart(published)) / 86_400_000);

  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return published.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const SV_MONTHS: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  mars: 2,
  apr: 3,
  april: 3,
  maj: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  aug: 7,
  augusti: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
}

function shortSvMonthDay(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"][
    date.getMonth()
  ];
  return `${day} ${month}`;
}

/** Platsbanken-style line, e.g. `Sista ansökningsdag: 06 jan.` */
export function applyByLabel(iso: string, now = new Date()): string | null {
  if (!iso) return null;
  const deadline = new Date(iso);
  if (Number.isNaN(deadline.getTime())) return null;

  const dayStart = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const daysLeft = Math.round((dayStart(deadline) - dayStart(now)) / 86_400_000);
  const line = `Sista ansökningsdag: ${shortSvMonthDay(deadline)}.`;

  if (daysLeft < 0) return `${line} (passerad)`;
  return line;
}

function inferYearForMonthDay(month: number, day: number, publishedIso: string, now: Date): number {
  const pub = publishedIso ? new Date(publishedIso) : now;
  const pubYear = Number.isNaN(pub.getTime()) ? now.getFullYear() : pub.getFullYear();
  let year = pubYear;
  let candidate = new Date(year, month, day);
  if (candidate.getTime() < dayStart(now) - 30 * 86_400_000 && month < now.getMonth()) {
    year += 1;
    candidate = new Date(year, month, day);
  }
  if (Number.isNaN(candidate.getTime())) return pubYear;
  return candidate.getFullYear();
}

function dayStart(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** `Sista ansökningsdag: 02 jan.` or `Sista ansökningsdatum är 31/12` in ad copy. */
function applyByFromDescription(hit: Record<string, unknown>, now: Date): string | null {
  const desc = isRecord(hit.description) ? hit.description : {};
  const blob = stripHtml(`${readString(desc.text)}\n${readString(desc.text_formatted)}`);
  if (!blob) return null;

  const labeled = blob.match(
    /sista\s+ansökningsdag\s*:?\s*(\d{1,2})\s*([a-zåäö]+)\.?/iu,
  );
  if (labeled) {
    const monthKey = labeled[2].toLowerCase().replace(/\.$/, "");
    const month = SV_MONTHS[monthKey];
    if (month !== undefined) {
      const day = Number.parseInt(labeled[1], 10);
      const year = inferYearForMonthDay(month, day, readString(hit.publication_date), now);
      const iso = new Date(year, month, day, 23, 59, 59).toISOString();
      return applyByLabel(iso, now);
    }
  }

  const slash = blob.match(/sista\s+ansökningsdatum\s*(?:är|:)?\s*(\d{1,2})\/(\d{1,2})\.?/iu);
  if (slash) {
    const day = Number.parseInt(slash[1], 10);
    const month = Number.parseInt(slash[2], 10) - 1;
    if (month >= 0 && month <= 11) {
      const year = inferYearForMonthDay(month, day, readString(hit.publication_date), now);
      const iso = new Date(year, month, day, 23, 59, 59).toISOString();
      return applyByLabel(iso, now);
    }
  }

  return null;
}

function resolveApplyBy(hit: Record<string, unknown>, now: Date): string | null {
  const iso =
    readString(hit.application_deadline) ||
    readString(hit.last_publication_date);
  if (iso) {
    const labeled = applyByLabel(iso, now);
    if (labeled) return labeled;
  }
  return applyByFromDescription(hit, now);
}

/**
 * JobTech leaves `workplace_address.city` empty on many ads and puts the
 * place name on `municipality` instead. The card still exposes that as city.
 */
export function mapJobTechHit(hit: unknown, now = new Date()): JobAd | null {
  if (!isRecord(hit)) return null;

  const id = readString(hit.id);
  const headline = readString(hit.headline);
  if (!id || !headline) return null;

  const employer = isRecord(hit.employer) ? hit.employer : {};
  const employerName =
    readString(employer.name) || readString(employer.workplace) || "Unknown employer";

  const place = isRecord(hit.workplace_address) ? hit.workplace_address : {};
  const city =
    readString(place.municipality) ||
    readString(place.city) ||
    readString(place.region) ||
    "Sweden";

  const occupationRaw = readLabel(hit.occupation_field) || readLabel(hit.occupation);
  const occupation =
    occupationRaw === "" || occupationRaw === "Övrigt" ? "Other" : occupationRaw;

  const salaryRaw = readLabel(hit.salary_type);

  return {
    id,
    headline,
    employerName,
    city,
    occupation,
    salary: SALARY_EN[salaryRaw] ?? salaryRaw,
    posted: postedLabel(readString(hit.publication_date), now),
    url: readString(hit.webpage_url) || null,
    applyBy: resolveApplyBy(hit, now),
  };
}

export function mapJobTechHits(hits: unknown[], now = new Date()): JobAd[] {
  return hits.flatMap((hit) => {
    const ad = mapJobTechHit(hit, now);
    return ad ? [ad] : [];
  });
}
