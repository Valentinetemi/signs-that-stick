import { normalizeAnswer } from "./matcher";
import type { PracticeSign } from "./signs";

export const FAMILY_STORAGE_KEY = "signs-that-stick:family:v1";
export const MAX_FAMILY_SIGNS = 24;
export const MAX_ENGLISH_LENGTH = 80;
export const MAX_NOTE_LENGTH = 160;

export type FamilySign = {
  id: string;
  english: string;
  note: string;
  createdAt: number;
};

export type FamilyState = {
  signs: FamilySign[];
};

export function createFamilyId(): string {
  return `family-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isFamilySignId(id: string): boolean {
  return id.startsWith("family-");
}

export function validateFamilyInput(
  english: string,
  note: string,
): { ok: true; english: string; note: string } | { ok: false; error: string } {
  const cleanEnglish = english.replace(/\s+/g, " ").trim();
  const cleanNote = note.replace(/\s+/g, " ").trim();
  if (!cleanEnglish) return { ok: false, error: "Add an English word or phrase." };
  if (cleanEnglish.length > MAX_ENGLISH_LENGTH) {
    return { ok: false, error: "Keep the phrase under 80 characters." };
  }
  if (cleanNote.length > MAX_NOTE_LENGTH) {
    return { ok: false, error: "Keep the family note under 160 characters." };
  }
  if (/https?:\/\//i.test(cleanEnglish) || /https?:\/\//i.test(cleanNote)) {
    return { ok: false, error: "Use words only, without links." };
  }
  return { ok: true, english: cleanEnglish, note: cleanNote };
}

export function familySignToPractice(sign: FamilySign): PracticeSign {
  const english = sign.english;
  return {
    id: sign.id,
    english,
    synonyms: [english, normalizeAnswer(english)].filter(Boolean),
    howTo: sign.note
      ? `Family note: ${sign.note} Watch a fluent signer if you can, then practice a clear, slow version of this sign.`
      : "Watch a fluent signer if you can, then practice a clear, slow version of this family sign.",
    note: sign.note,
    custom: true,
    referenceUrl: "https://www.lifeprint.com/asl101/index.htm",
    referenceLabel: "Lifeprint ASL University",
  };
}

export function addFamilySign(
  state: FamilyState,
  english: string,
  note: string,
  now: number = Date.now(),
): { state: FamilyState; error?: string } {
  const checked = validateFamilyInput(english, note);
  if (!checked.ok) return { state, error: checked.error };
  if (state.signs.length >= MAX_FAMILY_SIGNS) {
    return { state, error: "Our family can hold 24 signs." };
  }
  const duplicate = state.signs.some(
    (sign) => normalizeAnswer(sign.english) === normalizeAnswer(checked.english),
  );
  if (duplicate) {
    return { state, error: "That phrase is already in Our family." };
  }
  return {
    state: {
      signs: [
        ...state.signs,
        {
          id: createFamilyId(),
          english: checked.english,
          note: checked.note,
          createdAt: now,
        },
      ],
    },
  };
}

export function removeFamilySign(state: FamilyState, id: string): FamilyState {
  return { signs: state.signs.filter((sign) => sign.id !== id) };
}

export function emptyFamilyState(): FamilyState {
  return { signs: [] };
}

export function parseFamilyState(raw: string | null): FamilyState {
  if (!raw) return emptyFamilyState();
  try {
    const parsed = JSON.parse(raw) as FamilyState;
    if (!parsed || !Array.isArray(parsed.signs)) return emptyFamilyState();
    const signs = parsed.signs.filter(
      (sign) =>
        sign &&
        typeof sign.id === "string" &&
        typeof sign.english === "string" &&
        isFamilySignId(sign.id),
    );
    return { signs };
  } catch {
    return emptyFamilyState();
  }
}

export function serializeFamilyState(state: FamilyState): string {
  return JSON.stringify(state);
}
