"use client";

import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from "react";
import {
  CV_ACCEPT,
  CV_STORAGE_KEY,
  cvFileError,
  isStoredCv,
  readCvUpload,
  type CvUpload,
} from "@/lib/dashboard/cv-file";

/** The resume chosen on My CV or AI match, shared for this browser tab. */
export function useStoredCv() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cv, setCv] = useState<CvUpload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem(CV_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isStoredCv(parsed)) {
        setCv({ ...parsed, text: parsed.text ?? "" });
      }
    } catch {
      sessionStorage.removeItem(CV_STORAGE_KEY);
    }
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
      const stored = { name: next.name, size: next.size, type: next.type, text: next.text };
      sessionStorage.setItem(CV_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      setError("Could not read that file.");
    } finally {
      setReading(false);
    }
  }

  return { cv, error, reading, openPicker, inputRef, onFile };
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
