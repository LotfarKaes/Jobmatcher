import Groq from "groq-sdk";
import type { z } from "zod";
import { GROQ_CV_MODEL_FALLBACKS, groqApiKey } from "@/lib/cv/groq-config";

type GroqJsonOptions = {
  system: string;
  user: string;
  maxTokens?: number;
};

/** Groq chat with JSON object output, validated by a Zod schema (replaces OpenAI structured parse). */
export async function completeGroqJson<T extends z.ZodType>(
  schema: T,
  options: GroqJsonOptions,
): Promise<{ data: z.infer<T> | null; error: string | null }> {
  const apiKey = groqApiKey();
  if (!apiKey) {
    return { data: null, error: "GROQ_API_KEY is not set in .env.local" };
  }

  const groq = new Groq({ apiKey });
  const maxTokens = options.maxTokens ?? 1200;
  const errors: string[] = [];

  for (const model of GROQ_CV_MODEL_FALLBACKS) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        temperature: 0.15,
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: options.system },
          { role: "user", content: options.user },
        ],
      });

      const raw = completion.choices[0]?.message?.content?.trim();
      if (!raw) {
        errors.push(`${model}: empty response`);
        continue;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        errors.push(`${model}: invalid JSON`);
        continue;
      }

      const checked = schema.safeParse(parsed);
      if (!checked.success) {
        errors.push(`${model}: schema mismatch`);
        continue;
      }

      return { data: checked.data, error: null };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Groq request failed";
      errors.push(`${model}: ${message}`);
    }
  }

  return { data: null, error: errors.slice(0, 3).join(" | ") || "Groq failed" };
}