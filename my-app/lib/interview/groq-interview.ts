import { completeGroqJson } from "@/lib/groq/json-completion";
import { interviewSchema, type InterviewQuestion } from "@/lib/schemas/interview";

const SYSTEM = `You are an expert HR interviewer. Return JSON only with exactly four keys: question1, answer1, question2, answer2.
Generate exactly 2 interview questions for the role. Keep each question under 2 sentences.
Keep each answer short (2–4 sentences max) — a concise example answer, not an essay.`;

export async function generateInterviewQuestions(
  jobTitle: string,
  jobDescription: string,
  jobCompany: string
): Promise<{ data: InterviewQuestion | null; error: string | null }> {
  return completeGroqJson(interviewSchema, {
    system: SYSTEM,
    user: `Job title: ${jobTitle}\n\nJob description:\n${jobDescription}\n\nCompany: ${jobCompany}`,
    maxTokens: 800,
  });
}