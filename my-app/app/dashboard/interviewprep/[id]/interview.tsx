"use server";

import { KANBAN_CARDS, type KanbanCardData } from "@/lib/dashboard/kanban-content";
import { generateInterviewQuestions } from "@/lib/interview/groq-interview";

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
    const jobTitle = card?.title || "Unknown Job Title";

    const { data, error } = await generateInterviewQuestions(jobTitle, jobDescription);

    if (!data) {
      throw new Error(error ?? "Groq failed to generate interview questions.");
    }

    return { message: JSON.stringify(data), success: true };
  } catch (error) {
    console.error("Interview generation error:", error);
    return {
      message: `Failed to generate interview questions. ${error instanceof Error ? error.message : error}`,
      success: false,
    };
  }
}