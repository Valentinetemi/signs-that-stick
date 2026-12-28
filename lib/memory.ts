import { DAY_MS, MINUTE_MS } from "./time";

// Retention follows an exponential curve of elapsed time over stability S.
// A correct recall grows S so the curve falls more slowly. A miss shrinks S
// and brings the sign back soon. Review when predicted retention drops to 90 percent.

export const INITIAL_STABILITY_MS = 2 * 60 * MINUTE_MS;
export const MIN_STABILITY_MS = MINUTE_MS;
export const MAX_STABILITY_MS = 60 * DAY_MS;
export const REVIEW_RETENTION = 0.9;
export const SUCCESS_GROWTH = 2.2;
export const MISS_SHRINK = 0.45;

export function retention(elapsedMs: number, stabilityMs: number): number {
  if (stabilityMs <= 0) return 0;
  const elapsed = Math.max(0, elapsedMs);
  return Math.exp(-elapsed / stabilityMs);
}

export function reviewDelayMs(stabilityMs: number): number {
  const stable = Math.max(MIN_STABILITY_MS, stabilityMs);
  return Math.max(MINUTE_MS, -stable * Math.log(REVIEW_RETENTION));
}

export function growStability(stabilityMs: number): number {
  const current = Math.max(INITIAL_STABILITY_MS, stabilityMs);
  return Math.min(MAX_STABILITY_MS, Math.round(current * SUCCESS_GROWTH));
}

export function shrinkStability(stabilityMs: number): number {
  const current = Math.max(MIN_STABILITY_MS, stabilityMs || INITIAL_STABILITY_MS);
  return Math.max(MIN_STABILITY_MS, Math.round(current * MISS_SHRINK));
}

export function elapsedSinceReview(
  lastReviewedAt: number,
  now: number = Date.now(),
): number {
  if (!lastReviewedAt) return 0;
  return Math.max(0, now - lastReviewedAt);
}

export function currentRetention(
  lastReviewedAt: number,
  stabilityMs: number,
  now: number = Date.now(),
): number {
  if (!lastReviewedAt) return 1;
  return retention(elapsedSinceReview(lastReviewedAt, now), stabilityMs);
}

export function formatReviewLabel(dueAt: number, now: number = Date.now()): string {
  const delta = dueAt - now;
  if (delta <= 30_000) return "Review now";
  if (delta < 60 * MINUTE_MS) {
    const minutes = Math.max(1, Math.round(delta / MINUTE_MS));
    return minutes === 1 ? "Review in 1 min" : `Review in ${minutes} min`;
  }
  if (delta < 20 * 60 * MINUTE_MS) {
    const hours = Math.max(1, Math.round(delta / (60 * MINUTE_MS)));
    return hours === 1 ? "Review in 1 hour" : `Review in ${hours} hours`;
  }
  if (delta < 36 * 60 * MINUTE_MS) return "Review tomorrow";
  const days = Math.max(2, Math.round(delta / DAY_MS));
  return `Review in ${days} days`;
}

export type CurvePoint = {
  t: number;
  retention: number;
};

export function forgettingCurve(
  stabilityMs: number,
  horizonMs: number,
  steps: number = 24,
): CurvePoint[] {
  const horizon = Math.max(horizonMs, MINUTE_MS);
  const count = Math.max(2, steps);
  const points: CurvePoint[] = [];
  for (let i = 0; i <= count; i += 1) {
    const t = (horizon * i) / count;
    points.push({ t, retention: retention(t, stabilityMs) });
  }
  return points;
}
