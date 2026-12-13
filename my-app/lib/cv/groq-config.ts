/** Server-only Groq settings (set in .env or .env.local). */

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

export const GROQ_CV_MODEL =
  env("GROQ_CV_MODEL") || env("GROQ_MODEL") || "openai/gpt-oss-120b";

/** Models your Groq org can use (see models.list). Smaller model helps free-tier TPM. */
export const GROQ_CV_MODEL_FALLBACKS = [
  GROQ_CV_MODEL,
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
].filter((model, index, list) => model && list.indexOf(model) === index);

/** Keep prompts under free-tier TPM (~8k tokens/request). */
export const GROQ_CV_TEXT_LIMITS = [2_800, 1_600] as const;

export function groqApiKey(): string | null {
  const key = env("GROQ_API_KEY");
  return key ? key : null;
}

export function isGroqConfigured(): boolean {
  return groqApiKey() !== null;
}