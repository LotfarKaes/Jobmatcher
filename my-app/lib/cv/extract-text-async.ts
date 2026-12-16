import { extractCvText } from "./extract-text";

/**
 * Server PDF/DOCX extraction (no pdf-parse / PDF.js — safe on Vercel; avoids DOMMatrix).
 * Prefer browser-extracted text on upload when possible.
 */
export async function extractCvTextAsync(buffer: Buffer, fileName: string, mimeType: string): Promise<string> {
  return extractCvText(buffer, fileName, mimeType);
}