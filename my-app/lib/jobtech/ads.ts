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
  };
}

export function mapJobTechHits(hits: unknown[], now = new Date()): JobAd[] {
  return hits.flatMap((hit) => {
    const ad = mapJobTechHit(hit, now);
    return ad ? [ad] : [];
  });
}
