import { PDFParse } from "pdf-parse";
import { extractCvText } from "./extract-text";

/** PDF/DOCX text extraction with pdf-parse fallback for text-based PDFs. */
export async function extractCvTextAsync(buffer: Buffer, fileName: string, mimeType: string): Promise<string> {
  const lower = fileName.toLowerCase();
  const isPdf = lower.endsWith(".pdf") || mimeType === "application/pdf";

  if (isPdf) {
    const fromParser = await pdfParseText(buffer);
    const legacy = extractCvText(buffer, fileName, mimeType);
    const best = pickLongerMeaningful(fromParser, legacy);
    if (best.length >= 40) return best.slice(0, 20_000);
  }

  return extractCvText(buffer, fileName, mimeType);
}

async function pdfParseText(buffer: Buffer): Promise<string> {
  try {
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();
    return result.text?.replace(/\s+/g, " ").trim() ?? "";
  } catch {
    return "";
  }
}

function pickLongerMeaningful(a: string, b: string): string {
  const score = (text: string) => {
    const words = text.toLowerCase().match(/[a-zåäö][a-zåäö0-9+.#]{2,}/g) ?? [];
    return words.length * 10 + text.length;
  };
  return score(a) >= score(b) ? a : b;
}