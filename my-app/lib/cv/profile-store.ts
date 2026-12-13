import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { createClient } from "@/lib/supabase/server";
import { isCvProfile, type CvProfile } from "./profile";

type Store = Record<string, CvProfile>;

function filePath(): string {
  if (process.env.VERCEL) {
    return path.join("/tmp", "jobmatcher-cv-profiles.json");
  }
  return path.join(process.cwd(), "data", "cv-profiles.json");
}

export async function readProfile(userId: string): Promise<CvProfile | null> {
  const fromDb = await readProfileFromSupabase(userId);
  if (fromDb) return fromDb;
  const store = await readFileStore();
  const profile = store[userId];
  return profile && isCvProfile(profile) ? profile : null;
}

export async function writeProfile(userId: string, profile: CvProfile): Promise<void> {
  const saved = await writeProfileToSupabase(userId, profile);
  if (saved) return;
  await writeFileStore(userId, profile);
}

export async function deleteProfile(userId: string): Promise<void> {
  await deleteProfileFromSupabase(userId);
  const store = await readFileStore();
  delete store[userId];
  await persistFileStore(store);
}

async function readProfileFromSupabase(userId: string): Promise<CvProfile | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("cv_profiles").select("profile").eq("user_id", userId).maybeSingle();
    if (error || !data) return null;
    const profile = (data as { profile?: unknown }).profile;
    return profile && isCvProfile(profile) ? profile : null;
  } catch {
    return null;
  }
}

async function writeProfileToSupabase(userId: string, profile: CvProfile): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("cv_profiles").upsert({
      user_id: userId,
      profile,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      if (isMissingTableError(error.message)) return false;
      throw new Error(error.message);
    }
    return true;
  } catch (caught) {
    if (caught instanceof Error && isMissingTableError(caught.message)) return false;
    if (process.env.VERCEL) {
      throw caught instanceof Error ? caught : new Error("Could not save CV profile to database");
    }
    return false;
  }
}

async function deleteProfileFromSupabase(userId: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.from("cv_profiles").delete().eq("user_id", userId);
  } catch {
    // Optional table
  }
}

function isMissingTableError(message: string): boolean {
  return /does not exist|schema cache|PGRST205|relation.*cv_profiles/i.test(message);
}

async function readFileStore(): Promise<Store> {
  const file = filePath();
  try {
    const raw = await readFile(file, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    return parsed as Store;
  } catch {
    return {};
  }
}

async function writeFileStore(userId: string, profile: CvProfile): Promise<void> {
  const store = await readFileStore();
  store[userId] = profile;
  await persistFileStore(store);
}

async function persistFileStore(store: Store): Promise<void> {
  const file = filePath();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(store, null, 2), "utf8");
}