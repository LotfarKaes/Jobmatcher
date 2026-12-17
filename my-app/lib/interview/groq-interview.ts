import { completeGroqJson } from "@/lib/groq/json-completion";
import { interviewSchema, type InterviewQuestion } from "@/lib/schemas/interview";

const SYSTEM = `You are an expert HR interviewer. Return JSON only with exactly four keys: question1, answer1, question2, answer2.
Generate exactly 2 interview questions for the role. Write questions and answers in English.
Keep each question under 2 sentences.
Keep each answer short (2–4 sentences max) — a concise example answer a candidate could learn from, not an essay.
Tailor questions to the job title and description provided.`;

export async function generateInterviewQuestions(
  jobTitle: string,
  jobDescription: string,
): Promise<{ data: InterviewQuestion | null; error: string | null }> {
  return completeGroqJson(interviewSchema, {
    system: SYSTEM,
    user: `Job title: ${jobTitle}\n\nJob description:\n${jobDescription}`,
    maxTokens: 800,
  });
}