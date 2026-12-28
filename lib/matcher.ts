import type { PracticeSign } from "./signs";

export type GradeTarget = Pick<PracticeSign, "english" | "synonyms">;

export function normalizeAnswer(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function acceptedPhrases(sign: GradeTarget): string[] {
  return [sign.english, ...sign.synonyms].map(normalizeAnswer).filter(Boolean);
}

function containsPhrase(haystack: string, needle: string): boolean {
  if (!needle) return false;
  if (haystack === needle) return true;
  const paddedHaystack = ` ${haystack} `;
  const paddedNeedle = ` ${needle} `;
  return paddedHaystack.includes(paddedNeedle);
}

export function answersMatch(recognized: string, sign: GradeTarget): boolean {
  const normalized = normalizeAnswer(recognized);
  if (!normalized) return false;

  return acceptedPhrases(sign).some((phrase) => containsPhrase(normalized, phrase));
}

export type GradeResult = {
  correct: boolean;
  rawEnglish: string;
  normalized: string;
};

export function gradeRecognizedText(
  recognized: string,
  sign: GradeTarget,
): GradeResult {
  const rawEnglish = recognized ?? "";
  return {
    correct: answersMatch(rawEnglish, sign),
    rawEnglish,
    normalized: normalizeAnswer(rawEnglish),
  };
}
