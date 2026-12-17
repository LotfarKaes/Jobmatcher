import { z } from "zod";

export const coverLetterSchema = z.object({
  letter: z.string().min(80).max(2500),
});

export type CoverLetterResult = z.infer<typeof coverLetterSchema>;