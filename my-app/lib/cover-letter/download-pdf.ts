/**
 * Client-only: A4 PDF from plain cover letter text (pdf-lib — no jspdf/canvg).
 */
export function downloadCoverLetterPdf(letter: string, company: string): void {
  if (typeof window === "undefined") return;

  const safeName = company
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40) || "employer";

  void buildAndDownload(letter, safeName);
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 50;
const FONT_SIZE = 11;
const LINE_HEIGHT = FONT_SIZE * 1.45;
const MAX_WIDTH = PAGE_WIDTH - MARGIN * 2;

async function buildAndDownload(letter: string, fileSlug: string): Promise<void> {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const paragraphs = letter.split(/\n\n+/);

  for (const block of paragraphs) {
    const lines = wrapLines(block.trim(), font, FONT_SIZE, MAX_WIDTH);
    for (const line of lines) {
      if (y < MARGIN + LINE_HEIGHT) {
        page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
        y = PAGE_HEIGHT - MARGIN;
      }
      page.drawText(sanitizePdfText(line), {
        x: MARGIN,
        y: y - FONT_SIZE,
        size: FONT_SIZE,
        font,
      });
      y -= LINE_HEIGHT;
    }
    y -= LINE_HEIGHT * 0.5;
  }

  const bytes = await doc.save();
  const blob = new Blob([Uint8Array.from(bytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cover-letter-${fileSlug}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Standard Helvetica in pdf-lib is WinAnsi — replace uncommon chars when needed. */
function sanitizePdfText(text: string): string {
  return text
    .replace(/\u2019/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...");
}

function wrapLines(
  text: string,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  fontSize: number,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(sanitizePdfText(candidate), fontSize) > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}