import { z } from "zod";

/** Two practice Q&A pairs — short text for demos and lower token use. */
export const interviewSchema = z.object({
  question1: z.string().min(1).max(200),
  answer1: z.string().min(1).max(280),
  question2: z.string().min(1).max(200),
  answer2: z.string().min(1).max(280),
});

export type InterviewQuestion = z.infer<typeof interviewSchema>;