import { completeGroqJson } from "@/lib/groq/json-completion";
import type { CvProfile } from "@/lib/cv/profile";
import { coverLetterSchema } from "@/lib/schemas/cover-letter";

export type CoverLetterJobContext = {
  company: string;
  title: string;
  unit?: string;
  location?: string;
  salary?: string;
  summary: string;
  headline?: string;
  tags?: string[];
};

const SYSTEM = `You write tailored job application cover letters.
Return JSON only: { "letter": "..." }.

The letter must:
- Be written entirely in English (even if the job ad is in Swedish).
- Be about 140–160 words (strict).
- Use a standard structure: greeting, 2–3 short paragraphs (motivation + relevant skills/experience), professional closing with placeholder "[Your name]" if no name is given.
- Sound human, specific to this role and employer — not generic filler.
- Pull strengths from the candidate profile provided; do not invent degrees or employers not implied by the profile.
- Do not include markdown, bullet lists, or subject lines — plain letter text only.`;

function profileBlock(profile: CvProfile): string {
  const lines = [
    `CV file: ${profile.fileName}`,
    profile.titles.length ? `Target titles: ${profile.titles.join(", ")}` : "",
    profile.skills.length ? `Skills: ${profile.skills.join(", ")}` : "",
    profile.languages.length ? `Languages: ${profile.languages.join(", ")}` : "",
    profile.city ? `Location: ${profile.city}` : "",
    profile.jobType ? `Job type preference: ${profile.jobType}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

function jobBlock(job: CoverLetterJobContext): string {
  const lines = [
    `Company: ${job.company}`,
    `Role: ${job.title}`,
    job.unit ? `Team / occupation: ${job.unit}` : "",
    job.location ? `Location: ${job.location}` : "",
    job.headline ? `Fit headline: ${job.headline}` : "",
    `Role context / responsibilities (from ad match): ${job.summary}`,
    job.tags?.length ? `Tags: ${job.tags.join(", ")}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

export async function generateCoverLetter(
  job: CoverLetterJobContext,
  profile: CvProfile,
): Promise<{ data: string | null; error: string | null }> {
  const result = await completeGroqJson(coverLetterSchema, {
    system: SYSTEM,
    user: `JOB\n${jobBlock(job)}\n\nCANDIDATE PROFILE\n${profileBlock(profile)}`,
    maxTokens: 700,
  });

  if (!result.data) {
    return { data: null, error: result.error ?? "Could not generate cover letter" };
  }

  return { data: result.data.letter.trim(), error: null };
}