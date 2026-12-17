import { normalizeCvTextForParsing } from "@/lib/cv/normalize-cv-text";

/** Shared resume file rules used by My CV and AI match. */

export const CV_STORAGE_KEY = "jobmatcher-cv";

export const CV_ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Keep uploads under typical serverless JSON body limits (~4.5 MB on Vercel). */
export const CV_MAX_BYTES = 3 * 1024 * 1024;

const MAX_BYTES = CV_MAX_BYTES;

export type StoredCv = {
  name: string;
  size: number;
  type: string;
  /** Plain text read from the file. Empty when the file could not be read. */
  text: string;
};

/** Kept in memory only. A scanned PDF is sent once so the match request can read it. */
export type CvUpload = StoredCv & {
  dataBase64?: string;
};

export function isStoredCv(value: unknown): value is StoredCv {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.name === "string" &&
    typeof record.size === "number" &&
    typeof record.type === "string" &&
    (record.text === undefined || typeof record.text === "string")
  );
}

export function formatCvSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function cvFileError(file: File): string | null {
  const allowed =
    file.type === "application/pdf" ||
    file.type === "application/msword" ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    /\.(pdf|docx?)$/i.test(file.name);
  if (!allowed) return "Use a PDF or Word file.";
  if (file.size > MAX_BYTES) return "That file is larger than 3 MB (use a smaller PDF or Word export).";
  return null;
}

/** Pull readable text from a PDF or Word file in the browser. */
export async function readCvUpload(file: File): Promise<CvUpload> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const lower = file.name.toLowerCase();
  let text = "";

  if (lower.endsWith(".docx") || file.type.includes("wordprocessingml")) {
    text = await docxText(bytes);
  } else if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    text = pdfText(bytes);
  } else {
    text = plainRuns(bytes);
  }

  text = normalizeCvTextForParsing(text).slice(0, 12_000);
  const upload: CvUpload = {
    name: file.name,
    size: file.size,
    type: file.type || "document",
    text,
  };

  if (text.length < 40 && (lower.endsWith(".pdf") || file.type === "application/pdf")) {
    upload.dataBase64 = toBase64(bytes);
  }

  return upload;
}

function pdfText(bytes: Uint8Array): string {
  const raw = new TextDecoder("latin1").decode(bytes);
  const parts: string[] = [];
  const pattern = /\((?:\\.|[^\\)]){2,}\)/g;
  for (const match of raw.matchAll(pattern)) {
    const inner = match[0].slice(1, -1);
    const decoded = inner
      .replace(/\\n/g, " ")
      .replace(/\\r/g, " ")
      .replace(/\\t/g, " ")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
    if (/[A-Za-zÅÄÖåäö]{3}/.test(decoded)) parts.push(decoded);
    if (parts.join(" ").length > 14_000) break;
  }
  return parts.join(" ");
}

function plainRuns(bytes: Uint8Array): string {
  const raw = new TextDecoder("latin1").decode(bytes);
  const runs = raw.match(/[A-Za-zÅÄÖåäö][A-Za-zÅÄÖåäö0-9 ,.'’\/+-]{3,}/g) ?? [];
  return runs.join(" ");
}

async function docxText(bytes: Uint8Array): Promise<string> {
  const xml = await zipEntryText(bytes, "word/document.xml");
  if (!xml) return "";
  const parts: string[] = [];
  for (const match of xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)) {
    parts.push(match[1]);
  }
  return parts.join(" ");
}

async function zipEntryText(bytes: Uint8Array, wanted: string): Promise<string | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEocd(bytes);
  if (eocd < 0) return null;

  const count = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) return null;
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength + extraLength + commentLength;
    if (name !== wanted) continue;

    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const slice = bytes.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) return new TextDecoder().decode(slice);
    if (method === 8 && typeof DecompressionStream !== "undefined") {
      const copy = new ArrayBuffer(slice.byteLength);
      new Uint8Array(copy).set(slice);
      const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(stream).text();
    }
    return null;
  }
  return null;
}

function findEocd(bytes: Uint8Array): number {
  const start = Math.max(0, bytes.length - 22 - 0xffff);
  for (let index = bytes.length - 22; index >= start; index -= 1) {
    if (
      bytes[index] === 0x50 &&
      bytes[index + 1] === 0x4b &&
      bytes[index + 2] === 0x05 &&
      bytes[index + 3] === 0x06
    ) {
      return index;
    }
  }
  return -1;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}
