import { STARTER_SIGNS } from "./signs";

export const STORAGE_KEY = "signs-that-stick:progress:v1";
export const MINUTE_MS = 60_000;
export const DAY_MS = 24 * 60 * MINUTE_MS;
export const WRONG_RETRY_MS = MINUTE_MS;
export const FIRST_SUCCESS_MS = DAY_MS;
export const MASTERED_INTERVAL_MS = 7 * DAY_MS;
export const MASTERED_STREAK = 3;

export type CardProgress = {
  signId: string;
  dueAt: number;
  intervalMs: number;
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
    passCount: 0,
    failCount: 0,
    consecutivePasses: 0,
    mastered: false,
  };
}

export function createInitialProgress(now: number = Date.now()): ProgressState {
  const cards: Record<string, CardProgress> = {};
  for (const sign of STARTER_SIGNS) {
    cards[sign.id] = createCard(sign.id, now);
  }
  return { cards };
}

export function ensureProgress(
  state: ProgressState | null | undefined,
  now: number = Date.now(),
): ProgressState {
  const next = state?.cards ? { cards: { ...state.cards } } : createInitialProgress(now);
  for (const sign of STARTER_SIGNS) {
    if (!next.cards[sign.id]) {
      next.cards[sign.id] = createCard(sign.id, now);
    }
  }
  return next;
}

function nextSuccessInterval(previousMs: number): number {
  if (previousMs <= 0) return FIRST_SUCCESS_MS;
  return Math.round(previousMs * 2.5);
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
  const intervalMs = nextSuccessInterval(card.intervalMs);
  const consecutivePasses = card.consecutivePasses + 1;
  const mastered =
    consecutivePasses >= MASTERED_STREAK || intervalMs >= MASTERED_INTERVAL_MS;

  return {
    ...card,
    dueAt: now + intervalMs,
    intervalMs,
    passCount: card.passCount + 1,
    consecutivePasses,
    mastered,
  };
}

function applyWrong(card: CardProgress, now: number): CardProgress {
  return {
    ...card,
    dueAt: now + WRONG_RETRY_MS,
    intervalMs: 0,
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
        consecutivePasses: 0,
        mastered: false,
      },
    },
  };
}

export function isDue(card: CardProgress, now: number = Date.now()): boolean {
  return card.dueAt <= now;
}

export function dueCount(state: ProgressState, now: number = Date.now()): number {
  return Object.values(state.cards).filter((card) => isDue(card, now)).length;
}

export function masteredCount(state: ProgressState): number {
  return Object.values(state.cards).filter((card) => card.mastered).length;
}

export function dueSignIds(
  state: ProgressState,
  now: number = Date.now(),
): string[] {
  return STARTER_SIGNS.map((sign) => sign.id).filter((id) => {
    const card = state.cards[id];
    return card ? isDue(card, now) : true;
  });
}

export function pickNextSignId(
  state: ProgressState,
  now: number = Date.now(),
  skipId?: string,
): string | null {
  const due = dueSignIds(state, now);
  if (due.length === 0) return null;
  if (skipId && due.length > 1) {
    const withoutSkip = due.filter((id) => id !== skipId);
    if (withoutSkip.length > 0) return withoutSkip[0];
  }
  return due[0];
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
