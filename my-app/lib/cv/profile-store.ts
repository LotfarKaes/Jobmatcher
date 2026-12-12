import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { isCvProfile, type CvProfile } from "./profile";

const FILE = path.join(process.cwd(), "data", "cv-profiles.json");

type Store = Record<string, CvProfile>;

export async function readProfile(userId: string): Promise<CvProfile | null> {
  const store = await readStore();
  const profile = store[userId];
  return profile && isCvProfile(profile) ? profile : null;
}

export async function writeProfile(userId: string, profile: CvProfile): Promise<void> {
  const store = await readStore();
  store[userId] = profile;
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function deleteProfile(userId: string): Promise<void> {
  const store = await readStore();
  delete store[userId];
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(store, null, 2), "utf8");
}

async function readStore(): Promise<Store> {
  try {
    const raw = await readFile(FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    return parsed as Store;
  } catch {
    return {};
  }
}
