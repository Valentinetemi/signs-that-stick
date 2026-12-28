import {
  currentRetention,
  growStability,
  INITIAL_STABILITY_MS,
  reviewDelayMs,
  shrinkStability,
} from "./memory";
import { STARTER_SIGNS } from "./signs";
import { DAY_MS, MINUTE_MS } from "./time";

export { DAY_MS, MINUTE_MS };
export const STORAGE_KEY = "signs-that-stick:progress:v1";
export const WRONG_RETRY_MS = MINUTE_MS;
export const MASTERED_STABILITY_MS = 7 * DAY_MS;
export const MASTERED_STREAK = 3;

export type CardProgress = {
  signId: string;
  dueAt: number;
  intervalMs: number;
  stabilityMs: number;
  lastReviewedAt: number;
  passCount: number;
  failCount: number;
  consecutivePasses: number;
  mastered: boolean;
};

export type ProgressState = {
  cards: Record<string, CardProgress>;
};

export function createCard(signId: string, now: number): CardProgress {
  return {
    signId,
    dueAt: now,
    intervalMs: 0,
    stabilityMs: INITIAL_STABILITY_MS,
    lastReviewedAt: 0,
    passCount: 0,
    failCount: 0,
    consecutivePasses: 0,
    mastered: false,
  };
}

export function createInitialProgress(
  now: number = Date.now(),
  signIds: string[] = STARTER_SIGNS.map((sign) => sign.id),
): ProgressState {
  const cards: Record<string, CardProgress> = {};
  for (const signId of signIds) {
    cards[signId] = createCard(signId, now);
  }
  return { cards };
}

export function ensureProgress(
  state: ProgressState | null | undefined,
  now: number = Date.now(),
  signIds: string[] = STARTER_SIGNS.map((sign) => sign.id),
): ProgressState {
  const next = state?.cards
    ? { cards: { ...state.cards } }
    : createInitialProgress(now, signIds);
  for (const signId of signIds) {
    const existing = next.cards[signId];
    if (!existing) {
      next.cards[signId] = createCard(signId, now);
      continue;
    }
    next.cards[signId] = {
      ...createCard(signId, now),
      ...existing,
      stabilityMs: existing.stabilityMs || INITIAL_STABILITY_MS,
    };
  }
  return next;
}

export function applyAnswer(
  state: ProgressState,
  signId: string,
  correct: boolean,
  now: number = Date.now(),
): ProgressState {
  const current = state.cards[signId] ?? createCard(signId, now);
  const updated: CardProgress = correct
    ? applyCorrect(current, now)
    : applyWrong(current, now);

  return {
    cards: {
      ...state.cards,
      [signId]: updated,
    },
  };
}

function applyCorrect(card: CardProgress, now: number): CardProgress {
  const stabilityMs = growStability(card.stabilityMs);
  const intervalMs = reviewDelayMs(stabilityMs);
  const consecutivePasses = card.consecutivePasses + 1;
  const mastered =
    consecutivePasses >= MASTERED_STREAK || stabilityMs >= MASTERED_STABILITY_MS;

  return {
    ...card,
    dueAt: now + intervalMs,
    intervalMs,
    stabilityMs,
    lastReviewedAt: now,
    passCount: card.passCount + 1,
    consecutivePasses,
    mastered,
  };
}

function applyWrong(card: CardProgress, now: number): CardProgress {
  const stabilityMs = shrinkStability(card.stabilityMs);
  return {
    ...card,
    dueAt: now + WRONG_RETRY_MS,
    intervalMs: WRONG_RETRY_MS,
    stabilityMs,
    lastReviewedAt: now,
    failCount: card.failCount + 1,
    consecutivePasses: 0,
    mastered: false,
  };
}

export function markNeedsReview(
  state: ProgressState,
  signId: string,
  now: number = Date.now(),
): ProgressState {
  const current = state.cards[signId] ?? createCard(signId, now);
  return {
    cards: {
      ...state.cards,
      [signId]: {
        ...current,
        dueAt: now,
        intervalMs: 0,
        stabilityMs: shrinkStability(current.stabilityMs),
        consecutivePasses: 0,
        mastered: false,
      },
    },
  };
}

export function isDue(card: CardProgress, now: number = Date.now()): boolean {
  if (!card.lastReviewedAt) return true;
  return card.dueAt <= now;
}

export function dueCount(
  state: ProgressState,
  now: number = Date.now(),
  signIds?: string[],
): number {
  const ids = signIds ?? Object.keys(state.cards);
  return ids.filter((id) => {
    const card = state.cards[id];
    return card ? isDue(card, now) : true;
  }).length;
}

export function masteredCount(state: ProgressState, signIds?: string[]): number {
  const ids = signIds ?? Object.keys(state.cards);
  return ids.filter((id) => state.cards[id]?.mastered).length;
}

export function dueSignIds(
  state: ProgressState,
  now: number = Date.now(),
  signIds: string[] = STARTER_SIGNS.map((sign) => sign.id),
): string[] {
  return signIds.filter((id) => {
    const card = state.cards[id];
    return card ? isDue(card, now) : true;
  });
}

export function pickNextSignId(
  state: ProgressState,
  now: number = Date.now(),
  skipId?: string,
  signIds?: string[],
): string | null {
  const due = dueSignIds(state, now, signIds);
  if (due.length === 0) return null;
  if (skipId && due.length > 1) {
    const withoutSkip = due.filter((id) => id !== skipId);
    if (withoutSkip.length > 0) return withoutSkip[0];
  }
  return due[0];
}

export function cardRetention(
  card: CardProgress,
  now: number = Date.now(),
): number {
  return currentRetention(card.lastReviewedAt, card.stabilityMs, now);
}

export function serializeProgress(state: ProgressState): string {
  return JSON.stringify(state);
}

export function parseProgress(raw: string | null): ProgressState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ProgressState;
    if (!parsed || typeof parsed !== "object" || !parsed.cards) return null;
    return parsed;
  } catch {
    return null;
  }
}
