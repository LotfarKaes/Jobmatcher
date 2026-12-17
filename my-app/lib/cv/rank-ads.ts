import { mapJobTechHit, type JobAd } from "@/lib/jobtech/ads";
import { jobTypeById } from "@/lib/jobtech/job-types";
import { SKILL_TERMS, hasTerm } from "./terms";
import { type CvProfile } from "./profile";

const JOBTECH_SEARCH = "https://jobsearch.api.jobtechdev.se/search";
/** Max live AI-match cards shown on the dashboard. */
export const LIVE_MATCH_CARD_LIMIT = 8;

type AdText = {
  ad: JobAd;
  text: string;
};

type ScoredAd = {
  ad: JobAd;
  percent: number;
  reasons: string[];
};

export async function rankAdsForProfile(profile: CvProfile): Promise<ScoredAd[]> {
  const roleWord = profile.titles[0]
    ?.toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 3)
    .sort((a, b) => b.length - a.length)[0];
  const skillQueries =
    profile.searchQueries && profile.searchQueries.length > 0
      ? profile.searchQueries.slice(0, 3)
      : profile.skills.slice(0, 3);
  const searchSkills = (cityCode: string | null) =>
    Promise.all(skillQueries.map((query) => searchAds(query, cityCode, profile.regionCode, null)));
  let batches = await searchSkills(profile.cityCode);
  if (batches.flat().length < LIVE_MATCH_CARD_LIMIT * 2 && profile.cityCode && profile.regionCode) {
    batches = [...batches, ...(await searchSkills(null))];
  }
  if (roleWord) batches.push(await searchAds(`"${roleWord}"`, null, null, null));
  const seen = new Set<string>();
  const ads: AdText[] = [];
  for (const ad of batches.flat()) {
    if (seen.has(ad.ad.id)) continue;
    seen.add(ad.ad.id);
    ads.push(ad);
  }

  const ranked = ads.map((ad) => scoreAd(profile, ad)).sort((a, b) => b.percent - a.percent);
  const strong = ranked.filter((item) => item.percent >= 40);
  return pickCards(strong.length > 0 ? strong : ranked, profile).slice(0, LIVE_MATCH_CARD_LIMIT);
}

/** The main job title first, then one ad per skill, so the role is not crowded out. */
function pickCards(ranked: ScoredAd[], profile: CvProfile): ScoredAd[] {
  const picked: ScoredAd[] = [];
  const used = new Set<string>();
  const title = profile.titles[0]?.toLowerCase();
  if (title) {
    const titled = ranked.filter(
      (item) => !used.has(item.ad.id) && item.reasons.some((reason) => reason.toLowerCase().includes(title)),
    );
    const city = profile.city?.toLowerCase();
    const best = titled.find((item) => city && item.ad.city.toLowerCase().includes(city)) ?? titled[0];
    if (best) {
      picked.push(best);
      used.add(best.ad.id);
    }
  }
  for (const skill of profile.skills) {
    const needle = skill.toLowerCase();
    const best = ranked.find(
      (item) => !used.has(item.ad.id) && item.reasons.some((reason) => reason.toLowerCase().includes(needle)),
    );
    if (!best) continue;
    picked.push(best);
    used.add(best.ad.id);
  }
  for (const item of ranked) {
    if (used.has(item.ad.id)) continue;
    picked.push(item);
    used.add(item.ad.id);
  }
  return picked;
}

async function searchAds(
  query: string,
  cityCode: string | null,
  regionCode: string | null,
  jobType: string | null,
): Promise<AdText[]> {
  const url = new URL(JOBTECH_SEARCH);
  if (query) url.searchParams.set("q", query);
  if (cityCode) url.searchParams.set("municipality", cityCode);
  else if (regionCode) url.searchParams.set("region", regionCode);
  const type = jobTypeById(jobType);
  if (type) url.searchParams.append(type.field, type.code);
  url.searchParams.set("limit", "20");

  const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!response.ok) throw new Error("JobTech search failed");
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || !Array.isArray((data as { hits?: unknown }).hits)) return [];
  return (data as { hits: unknown[] }).hits.flatMap((hit) => {
    const ad = mapJobTechHit(hit);
    if (!ad || typeof hit !== "object" || hit === null) return [];
    const description = (hit as { description?: { text?: unknown } }).description?.text;
    const extra = typeof description === "string" ? description.slice(0, 500) : "";
    return [{ ad, text: `${ad.headline} ${ad.occupation} ${ad.city} ${extra}`.toLowerCase() }];
  });
}

function skillMatches(text: string, label: string): boolean {
  const group = SKILL_TERMS.find((item) => item.label === label);
  const terms = group?.terms ?? [label.toLowerCase()];
  return terms.some((term) => hasTerm(text, term));
}

function scoreAd(profile: CvProfile, item: AdText): ScoredAd {
  const ad = item.ad;
  const headline = ad.headline.toLowerCase();
  const body = item.text;
  let score = 0;
  const reasons: string[] = [];
  const signals = [...new Set([...profile.skills, ...(profile.searchQueries ?? [])])];
  const headlineSkills = signals.filter((skill) => skillMatches(headline, skill));
  const bodySkills = signals.filter((skill) => !headlineSkills.includes(skill) && skillMatches(body, skill));

  if (headlineSkills.length > 0) {
    score += Math.min(76, 64 + (headlineSkills.length - 1) * 12);
    reasons.push(`Title mentions ${headlineSkills.join(", ")}`);
  }
  if (bodySkills.length > 0) {
    score += Math.min(48, bodySkills.length * 16);
    reasons.push(`Ad matches ${bodySkills.join(", ")}`);
  }

  const title = profile.titles[0];
  let titleHits = 0;
  if (title) {
    const words = title.toLowerCase().split(/\s+/).filter((word) => word.length > 2);
    const roleWord = [...words].sort((a, b) => b.length - a.length)[0];
    if (roleWord && hasTerm(headline, roleWord)) {
      titleHits = 1;
      score += 62;
      reasons.unshift(`Close to your role ${title}`);
    } else if (roleWord && hasTerm(body, roleWord)) {
      titleHits = 1;
      score += 24;
      reasons.push(`Close to your role ${title}`);
    }
  }

  if (profile.city && hasTerm(ad.city.toLowerCase(), profile.city.toLowerCase())) {
    score += 16;
    reasons.push(`In ${profile.city}`);
  }

  if (headlineSkills.length === 0 && bodySkills.length === 0 && titleHits === 0) {
    score = Math.min(score, 30);
  }

  return {
    ad,
    percent: Math.max(0, Math.min(97, score)),
    reasons,
  };
}

export function matchFromScore(item: ScoredAd) {
  const company = item.ad.employerName || "Employer";
  const letters = company
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
  const summary =
    item.reasons.length > 0
      ? `${item.reasons.join(". ")}.`
      : `${item.ad.occupation} in ${item.ad.city}.`;
  return {
    id: item.ad.id,
    tabLabel: company,
    job: {
      company: company.toUpperCase(),
      unit: item.ad.occupation,
      title: item.ad.headline,
      logoText: letters || "CV",
      location: item.ad.city,
      salary: item.ad.salary || "Salary not listed",
      indexedAgo: item.ad.posted || "Live on Platsbanken",
      tags: [...new Set([item.ad.occupation, item.ad.city, "Profile match"].filter(Boolean))],
      primaryTag: item.ad.occupation,
      jobId: item.ad.id,
      url: item.ad.url,
      applyBy: item.ad.applyBy,
    },
    fit: {
      percent: item.percent,
      ringLabel: "Profile fit",
      fitBadge: item.percent >= 80 ? "Strong fit" : item.percent >= 60 ? "Good fit" : "Partial fit",
      headline: item.reasons[0] ?? "Matched from your saved profile",
      summary,
    },
  };
}
