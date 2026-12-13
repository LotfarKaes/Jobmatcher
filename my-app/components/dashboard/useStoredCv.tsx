"use client";

import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from "react";
import type { CvProfile } from "@/lib/cv/profile";
import { readJsonResponse } from "@/lib/api/read-json-response";
import {
  CV_ACCEPT,
  CV_STORAGE_KEY,
  cvFileError,
  isStoredCv,
  readCvUpload,
  type CvUpload,
} from "@/lib/dashboard/cv-file";

const MIN_TEXT_FOR_TEXT_ONLY_UPLOAD = 40;

/** The resume chosen on My CV or AI match, shared for this browser tab. */
export function useStoredCv() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cv, setCv] = useState<CvUpload | null>(null);
  const [profile, setProfile] = useState<CvProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem(CV_STORAGE_KEY);
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isStoredCv(parsed)) setCv({ ...parsed, text: parsed.text ?? "" });
      } catch {
        sessionStorage.removeItem(CV_STORAGE_KEY);
      }
    }

    void fetch("/api/profile")
      .then((response) => readJsonResponse(response))
      .then((body: unknown) => {
        if (!isRecord(body)) return;
        if (body.profile === null) {
          sessionStorage.removeItem(CV_STORAGE_KEY);
          setCv(null);
          setProfile(null);
          return;
        }
        if (isProfile(body.profile)) setProfile(body.profile);
      })
      .catch((caught) => {
        console.warn("[cv] profile load:", caught instanceof Error ? caught.message : caught);
      });
  }, []);

  function openPicker() {
    inputRef.current?.click();
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const problem = cvFileError(file);
    if (problem) {
      setError(problem);
      return;
    }
    setReading(true);
    setError(null);
    try {
      const next = await readCvUpload(file);
      setCv(next);
      sessionStorage.setItem(
        CV_STORAGE_KEY,
        JSON.stringify({ name: next.name, size: next.size, type: next.type, text: next.text }),
      );
      const saved = await saveProfile(file, next.text);
      setProfile(saved);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not read that file.");
    } finally {
      setReading(false);
    }
  }

  return { cv, profile, error, reading, openPicker, inputRef, onFile };
}

async function saveProfile(file: File, text: string): Promise<CvProfile> {
  const trimmedText = text.replace(/\s+/g, " ").trim();
  const textOnly = trimmedText.length >= MIN_TEXT_FOR_TEXT_ONLY_UPLOAD;
  const payload: Record<string, string> = {
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    text: trimmedText.slice(0, 12_000),
  };
  if (!textOnly) {
    payload.dataBase64 = await fileToBase64(file);
  }
  const response = await fetch("/api/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body: unknown = await readJsonResponse(response);
  if (!response.ok || !isRecord(body) || !isProfile(body.profile)) {
    const groqHint =
      isRecord(body) && typeof body.groqError === "string" && body.groqError ? ` Groq: ${body.groqError}` : "";
    const message =
      (isRecord(body) && typeof body.error === "string" ? body.error : "Could not save the CV profile") + groqHint;
    throw new Error(message);
  }
  const profile = body.profile;
  if (isRecord(body) && typeof body.groqError === "string" && body.groqError && profile.parsedWith !== "groq") {
    console.warn("[cv] Groq parse failed:", body.groqError);
  }
  return profile;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProfile(value: unknown): value is CvProfile {
  if (!isRecord(value)) return false;
  return typeof value.fileName === "string" && Array.isArray(value.skills) && Array.isArray(value.titles);
}

export function CvFileInput({
  inputRef,
  onFile,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onFile: (file: File | undefined) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept={CV_ACCEPT}
      className="sr-only"
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        onFile(event.target.files?.[0]);
        event.target.value = "";
      }}
    />
  );
}
