import { isFamilySignId, MAX_ENGLISH_LENGTH, validateFamilyInput } from "./family";
import { isStarterSignId } from "./signs";

export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export type GenerateRequest = {
  signId?: string;
  english?: string;
};

export type CheckFields = {
  signId?: string;
  english?: string;
  demo?: string;
};

export function resolvePracticeTarget(input: {
  signId?: string;
  english?: string;
}):
  | { ok: true; signId: string; english: string; custom: boolean }
  | { ok: false; status: number; error: string } {
  const signId = (input.signId ?? "").trim();
  if (!signId) {
    return { ok: false, status: 400, error: "signId is required." };
  }

  if (isStarterSignId(signId)) {
    return { ok: true, signId, english: "", custom: false };
  }

  if (!isFamilySignId(signId)) {
    return { ok: false, status: 400, error: "Unknown signId." };
  }

  const checked = validateFamilyInput(input.english ?? "", "");
  if (!checked.ok) {
    return { ok: false, status: 400, error: checked.error };
  }
  if (checked.english.length > MAX_ENGLISH_LENGTH) {
    return { ok: false, status: 400, error: "Keep the phrase under 80 characters." };
  }

  return { ok: true, signId, english: checked.english, custom: true };
}

export function validateVideoFile(file: File | null):
  | { ok: true; file: File }
  | { ok: false; status: number; error: string } {
  if (!file) {
    return { ok: false, status: 400, error: "A video clip is required." };
  }
  if (file.size <= 0) {
    return { ok: false, status: 400, error: "The video clip is empty." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return { ok: false, status: 413, error: "Keep clips under 25 MB." };
  }
  const type = file.type || "";
  if (type && !type.startsWith("video/") && type !== "application/octet-stream") {
    return { ok: false, status: 400, error: "Upload a video clip." };
  }
  return { ok: true, file };
}

export function isSafeCacheKey(key: string): boolean {
  return /^[a-z0-9-]{1,80}$/.test(key);
}
