import zlib from "zlib";

/** Read text from a PDF or Word file on the server. */
export function extractCvText(buffer: Buffer, fileName: string, mimeType: string): string {
  const lower = fileName.toLowerCase();
  let text = "";
  if (lower.endsWith(".docx") || mimeType.includes("wordprocessingml")) {
    text = docxText(buffer);
  } else if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
    text = pdfText(buffer);
  } else {
    text = readableRuns(buffer.toString("latin1"));
  }
  return text.replace(/\s+/g, " ").trim().slice(0, 20_000);
}

function pdfText(buffer: Buffer): string {
  const source = buffer.toString("latin1");
  const parts: string[] = [];
  let cursor = 0;
  while (cursor < source.length) {
    const marker = source.indexOf("stream", cursor);
    if (marker < 0) break;
    let start = marker + "stream".length;
    if (buffer[start] === 0x0d) start += 1;
    if (buffer[start] === 0x0a) start += 1;
    let end = source.indexOf("endstream", start);
    if (end < 0) break;
    while (end > start && (buffer[end - 1] === 0x0a || buffer[end - 1] === 0x0d)) end -= 1;
    const dictStart = source.lastIndexOf("<<", marker);
    const dict = dictStart >= 0 ? source.slice(dictStart, marker) : "";
    cursor = end + "endstream".length;
    if (/\/Subtype\s*\/Image/.test(dict)) continue;
    try {
      const decoded = applyFilters(buffer.subarray(start, end), pdfFilters(dict));
      parts.push(literalStrings(decoded.toString("latin1")));
    } catch {
      continue;
    }
  }
  return parts.join(" ");
}

function pdfFilters(dict: string): string[] {
  const list = dict.match(/\/Filter\s*\[([^\]]+)\]/);
  if (list) return [...list[1].matchAll(/\/([A-Za-z0-9]+)/g)].map((match) => match[1]);
  const single = dict.match(/\/Filter\s*\/([A-Za-z0-9]+)/);
  return single ? [single[1]] : [];
}

function applyFilters(data: Buffer, filters: string[]): Buffer {
  let current = data;
  for (const filter of filters) {
    if (filter === "ASCII85Decode") current = ascii85Decode(current.toString("latin1"));
    else if (filter === "FlateDecode") current = zlib.inflateSync(current);
  }
  return current;
}

function ascii85Decode(input: string): Buffer {
  const out: number[] = [];
  let group: number[] = [];
  for (const char of input) {
    if (char <= " ") continue;
    if (char === "z" && group.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }
    if (char === "~") break;
    group.push(char.charCodeAt(0));
    if (group.length === 5) {
      let value = 0;
      for (const code of group) value = value * 85 + (code - 33);
      out.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
      group = [];
    }
  }
  if (group.length > 1) {
    const padded = group.concat(Array(5 - group.length).fill(117));
    let value = 0;
    for (const code of padded) value = value * 85 + (code - 33);
    const bytes = [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
    for (let index = 0; index < group.length - 1; index += 1) out.push(bytes[index]);
  }
  return Buffer.from(out);
}

function literalStrings(raw: string): string {
  const parts: string[] = [];
  for (const decoded of hexStrings(raw)) {
    if (/[A-Za-zÅÄÖåäö]{3}/.test(decoded)) parts.push(decoded);
    if (parts.join(" ").length > 24_000) return parts.join(" ");
  }
  const pattern = /\((?:\\.|[^\\)]){2,}\)/g;
  for (const match of raw.matchAll(pattern)) {
    const decoded = match[0]
      .slice(1, -1)
      .replace(/\\n/g, " ")
      .replace(/\\r/g, " ")
      .replace(/\\t/g, " ")
      .replace(/\\([0-7]{1,3})/g, (_, octal: string) => String.fromCharCode(Number.parseInt(octal, 8)))
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
    if (/[A-Za-zÅÄÖåäö]{3}/.test(decoded)) parts.push(decoded);
    if (parts.join(" ").length > 24_000) break;
  }
  const joined = parts.join(" ");
  return joined.length >= 40 ? joined : readableRuns(raw);
}

function hexStrings(raw: string): string[] {
  const out: string[] = [];
  for (const match of raw.matchAll(/<([0-9A-Fa-f]{8,})>/g)) {
    const hex = match[1];
    if (hex.length % 2 !== 0) continue;
    let decoded = "";
    for (let index = 0; index < hex.length; index += 2) {
      decoded += String.fromCharCode(Number.parseInt(hex.slice(index, index + 2), 16));
    }
    if (hex.length >= 8 && hex.slice(0, 4).toLowerCase() === "feff") {
      let wide = "";
      for (let index = 4; index + 3 < hex.length; index += 4) {
        const code = Number.parseInt(hex.slice(index, index + 4), 16);
        if (code) wide += String.fromCharCode(code);
      }
      if (wide.trim()) decoded = wide;
    }
    decoded = decoded.replace(/\u0000/g, " ").replace(/\s+/g, " ").trim();
    if (decoded.length >= 3) out.push(decoded);
  }
  return out;
}

function readableRuns(raw: string): string {
  return (raw.match(/[A-Za-zÅÄÖåäö][A-Za-zÅÄÖåäö0-9 +#./-]{3,}/g) ?? []).join(" ");
}

function docxText(buffer: Buffer): string {
  const xml = zipEntry(buffer, "word/document.xml");
  if (!xml) return readableRuns(buffer.toString("latin1"));
  const parts: string[] = [];
  for (const match of xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)) parts.push(match[1]);
  return parts.join(" ");
}

function zipEntry(buffer: Buffer, wanted: string): string | null {
  const eocd = findEocd(buffer);
  if (eocd < 0) return null;
  const count = buffer.readUInt16LE(eocd + 10);
  let cursor = buffer.readUInt32LE(eocd + 16);
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) return null;
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString("utf8", cursor + 46, cursor + 46 + nameLength);
    cursor += 46 + nameLength + extraLength + commentLength;
    if (name !== wanted) continue;
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const slice = buffer.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) return slice.toString("utf8");
    if (method === 8) return zlib.inflateRawSync(slice).toString("utf8");
    return null;
  }
  return null;
}

function findEocd(buffer: Buffer): number {
  const start = Math.max(0, buffer.length - 22 - 0xffff);
  for (let index = buffer.length - 22; index >= start; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) return index;
  }
  return -1;
}
