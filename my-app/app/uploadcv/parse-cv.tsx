"use server";

import { extractCvTextAsync } from "@/lib/cv/extract-text-async";
import { completeGroqJson } from "@/lib/groq/json-completion";
import { cvSchema } from "@/lib/schemas/cv";

const DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const CV_SYSTEM = `You are an expert HR CV parser. Return JSON only matching the requested structure.
Use CV facts only. Never invent details—use null for missing fields. experience[].endDate null when current; isCurrent true when ongoing.`;

export type ActionState = {
  message: string;
  success?: boolean;
};

export async function uploadFileAction(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const file = formData.get("file") as File;

  if (!file || file.size === 0) {
    return { message: "Please select a valid file.", success: false };
  }

  if (file.size > 2 * 1024 * 1024) {
    return { message: "File too large", success: false };
  }

  if (
    !file.type.includes("text") &&
    !file.type.includes("application/pdf") &&
    file.type !== DOCX_MIME_TYPE
  ) {
    return { message: "Only text, PDF, and DOCX files allowed", success: false };
  }

  try {
    let rawText: string;

    if (file.type.includes("text")) {
      rawText = await file.text();
    } else {
      const buffer = Buffer.from(await file.arrayBuffer());
      rawText = await extractCvTextAsync(buffer, file.name, file.type || "");
    }

    const trimmed = rawText.replace(/\s+/g, " ").trim();
    if (trimmed.length < 40) {
      return {
        message: "Could not read enough text from that file. Use a text-based PDF or Word export.",
        success: false,
      };
    }

    const { data, error } = await completeGroqJson(cvSchema, {
      system: CV_SYSTEM,
      user: `Parse this CV text:\n\n${trimmed.slice(0, 12_000)}`,
      maxTokens: 2_500,
    });

    if (!data) {
      throw new Error(error ?? "Groq failed to parse the CV.");
    }

    return { message: JSON.stringify(data), success: true };
  } catch (error) {
    console.error("CV parsing error:", error);
    return {
      message: `Failed to parse file. ${error instanceof Error ? error.message : error}`,
      success: false,
    };
  }
}