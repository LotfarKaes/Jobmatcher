"use server";

import { KANBAN_CARDS, type KanbanCardData } from "@/lib/dashboard/kanban-content";
import { generateInterviewQuestions } from "@/lib/interview/groq-interview";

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
    const jobCompany = card?.company || "Unknown Company";
    const jobTitle = card?.title || "Unknown Job Title";
    const jobDescription = card?.description || "";

    const { data, error } = await generateInterviewQuestions(jobTitle, jobDescription, jobCompany);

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