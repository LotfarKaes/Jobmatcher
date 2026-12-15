import { z } from 'zod';

export const interviewSchema = z.object({
  question1: z.string().describe('Interview question.'),
  answer1: z.string().describe('Expected answer to the interview question.'),
  question2: z.string().describe('Interview question.'),
  answer2: z.string().describe('Expected answer to the interview question.'),
  question3: z.string().describe('Interview question.'),
  answer3: z.string().describe('Expected answer to the interview question.'),
  question4: z.string().describe('Interview question.'),
  answer4: z.string().describe('Expected answer to the interview question.'),
  question5: z.string().describe('Interview question.'),
  answer5: z.string().describe('Expected answer to the interview question.'),
  question6: z.string().describe('Interview question.'),
  answer6: z.string().describe('Expected answer to the interview question.'),
  question7: z.string().describe('Interview question.'),
  answer7: z.string().describe('Expected answer to the interview question.'),
  question8: z.string().describe('Interview question.'),
  answer8: z.string().describe('Expected answer to the interview question.'),
  question9: z.string().describe('Interview question.'),
  answer9: z.string().describe('Expected answer to the interview question.'),
  question10: z.string().describe('Interview question.'),
  answer10: z.string().describe('Expected answer to the interview question.'),
  question11: z.string().describe('Interview question.'),
  answer11: z.string().describe('Expected answer to the interview question.'),
  question12: z.string().describe('Interview question.'),
  answer12: z.string().describe('Expected answer to the interview question.'),
  question13: z.string().describe('Interview question.'),
  answer13: z.string().describe('Expected answer to the interview question.'),
  question14: z.string().describe('Interview question.'),
  answer14: z.string().describe('Expected answer to the interview question.'),
  question15: z.string().describe('Interview question.'),
  answer15: z.string().describe('Expected answer to the interview question.')
});

export type InterviewQuestion = z.infer<typeof interviewSchema>;
