import { NextResponse } from "next/server";
import { extractCvText } from "@/lib/cv/extract-text";
import { buildCvProfile, isCvProfile, pickCvText } from "@/lib/cv/profile";
import { readProfile, writeProfile } from "@/lib/cv/profile-store";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const profile = await readProfile(userId);
  return NextResponse.json({ profile });
}

export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  let body: { name?: unknown; mimeType?: unknown; dataBase64?: unknown; text?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.slice(0, 180) : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
  const dataBase64 = typeof body.dataBase64 === "string" ? body.dataBase64 : "";
  if (!name || !dataBase64) {
    return NextResponse.json({ error: "A CV file is required" }, { status: 400 });
  }

  const buffer = Buffer.from(dataBase64, "base64");
  if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
    return NextResponse.json({ error: "Use a PDF or Word file under 8 MB" }, { status: 400 });
  }

  const serverText = extractCvText(buffer, name, mimeType);
  const clientText = typeof body.text === "string" ? body.text : "";
  const text = pickCvText(serverText, clientText);
  if (text.trim().length < 40) {
    return NextResponse.json(
      { error: "Could not read enough text from that CV. Use a text-based PDF or a Word file." },
      { status: 422 },
    );
  }

  const profile = buildCvProfile(text, name);
  if (!isCvProfile(profile)) {
    return NextResponse.json({ error: "Could not build a profile" }, { status: 422 });
  }
  await writeProfile(userId, profile);
  return NextResponse.json({ profile });
}

async function currentUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}
