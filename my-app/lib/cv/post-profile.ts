import { NextResponse } from "next/server";
import { assembleCvProfile } from "@/lib/cv/assemble-profile";
import { extractCvTextAsync } from "@/lib/cv/extract-text-async";
import { extractCvText } from "@/lib/cv/extract-text";
import { normalizeCvTextForParsing } from "@/lib/cv/normalize-cv-text";
import { isCvProfile, pickCvText } from "@/lib/cv/profile";
import { writeProfile } from "@/lib/cv/profile-store";

export async function handlePostProfile(
  request: Request,
  userId: string,
): Promise<NextResponse> {
  let body: { name?: unknown; mimeType?: unknown; dataBase64?: unknown; text?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.slice(0, 180) : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
  const dataBase64 = typeof body.dataBase64 === "string" ? body.dataBase64 : "";
  const clientText = typeof body.text === "string" ? body.text.replace(/\s+/g, " ").trim().slice(0, 12_000) : "";

  if (!name) {
    return NextResponse.json({ error: "A CV file name is required" }, { status: 400 });
  }

  let text = clientText;

  if (dataBase64) {
    const buffer = Buffer.from(dataBase64, "base64");
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Use a PDF or Word file under 8 MB" }, { status: 400 });
    }
    const serverText = await extractCvTextAsync(buffer, name, mimeType);
    text = pickCvText(serverText, clientText);
    if (text.trim().length < 30) {
      const retry = pickCvText(extractCvText(buffer, name, mimeType), clientText);
      if (retry.trim().length >= 30) text = retry;
    }
  }

  text = normalizeCvTextForParsing(text);

  if (text.trim().length < 30) {
    return NextResponse.json(
      {
        error:
          "Could not read enough text from that CV. Use a text-based PDF or Word file, or export from Word/Google Docs.",
      },
      { status: 422 },
    );
  }

  const { profile, groqError } = await assembleCvProfile(text, name);
  if (!isCvProfile(profile)) {
    return NextResponse.json({ error: "Could not build a profile" }, { status: 422 });
  }
  const toSave = profile;
  await writeProfile(userId, toSave);
  return NextResponse.json({
    profile: toSave,
    groqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
  });
}