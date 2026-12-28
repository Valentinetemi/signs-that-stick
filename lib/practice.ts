import type { CardProgress } from "./scheduler";

export type PracticeMode = "learn" | "test";

export function practiceMode(card: CardProgress | undefined): PracticeMode {
  if (!card) return "learn";
  return card.passCount >= 1 ? "test" : "learn";
}

export function shouldShowDemoVideo(
  mode: PracticeMode,
  hintVisible: boolean,
): boolean {
  if (mode === "learn") return true;
  return hintVisible;
}

export function hintMarksReview(mode: PracticeMode, hintVisible: boolean): boolean {
  return mode === "test" && hintVisible;
}
