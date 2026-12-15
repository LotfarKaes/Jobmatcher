"use server";

import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { interviewSchema } from '@/lib/schemas/interview';
import { KANBAN_CARDS, type KanbanCardData } from "@/lib/dashboard/kanban-content";

const openai = new OpenAI({
  apiKey: '',
});

const jobDescription = `
We are seeking a skilled Fullstack Developer to join our dynamic team. The ideal candidate will have a strong understanding of web technologies, user interface design, and responsive web development. Responsibilities include developing new user-facing features, building reusable code and libraries, and optimizing applications for maximum speed and scalability. Proficiency in JavaScript, HTML, CSS, and modern frontend frameworks is required. Experience with version control systems and agile methodologies is a plus.
`;

export type ActionState = {
  message: string;
  success?: boolean;
};

export async function interviewAction({
  params,
}: {
  params: { id: string };
}): Promise<ActionState> {
    try {
      const interviewCards = KANBAN_CARDS.interview;
      const card = interviewCards.find((item) => item.id === params.id) as KanbanCardData | undefined;
      const jobTitle = card?.title || 'Unknown Job Title';
      const completion = await openai.chat.completions.parse({
        model: 'gpt-4o-mini',
        temperature: 0, // Keeps extraction deterministic and factual
        messages: [
          {
            role: 'system',
            content:
              'You are an expert HR recruitment interviewer. Generate structured interview questions for a job with the following job description. Focus on relevant skills, experience, and qualifications.',
          },
          {
            role: 'user',
            content: jobTitle
          },          
        ],
        response_format: zodResponseFormat(interviewSchema, 'interview'),
      });
      
      const parsedData = completion.choices[0]?.message.parsed;
      
      if (!parsedData) {
        throw new Error('OpenAI failed to generate interview questions.');
      }
      return { message: JSON.stringify(parsedData), success: true };
    } catch (error) {
      console.error('Interview generation error:', error);
      return { message: "Failed to generate interview questions." + error };
    } 
}