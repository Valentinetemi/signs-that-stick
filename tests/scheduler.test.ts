import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  currentRetention,
  formatReviewLabel,
  growStability,
  retention,
  REVIEW_RETENTION,
  shrinkStability,
} from "../lib/memory";
import {
  applyAnswer,
  createInitialProgress,
  dueCount,
  isDue,
  markNeedsReview,
  masteredCount,
  pickNextSignId,
} from "../lib/scheduler";

describe("spaced repetition and forgetting model", () => {
  it("starts every starter sign as due", () => {
    const now = 1_700_000_000_000;
    const state = createInitialProgress(now);
    assert.ok(dueCount(state, now) >= 10);
    assert.ok(dueCount(state, now - 5_000) >= 10);
  });

  it("uses R(t) = exp(-t / S) for predicted retention", () => {
    const stability = 10_000;
    assert.equal(retention(0, stability), 1);
    const later = retention(stability, stability);
    assert.ok(Math.abs(later - Math.exp(-1)) < 1e-10);
  });

  it("grows stability on a correct recall and spaces the next review", () => {
    const now = 1_700_000_000_000;
    const start = createInitialProgress(now);
    const before = start.cards.water.stabilityMs;
    const next = applyAnswer(start, "water", true, now);
    assert.ok(next.cards.water.stabilityMs > before);
    assert.equal(next.cards.water.stabilityMs, growStability(before));
    assert.equal(isDue(next.cards.water, now), false);
    assert.ok(next.cards.water.dueAt > now);
    assert.equal(next.cards.water.passCount, 1);
  });

  it("shrinks stability on a miss and brings the sign back quickly", () => {
    const now = 1_700_000_000_000;
    const learned = applyAnswer(createInitialProgress(now), "milk", true, now);
    const missed = applyAnswer(learned, "milk", false, now + 1_000);
    assert.equal(missed.cards.milk.stabilityMs, shrinkStability(learned.cards.milk.stabilityMs));
    assert.ok(missed.cards.milk.dueAt - (now + 1_000) <= 60_000);
    assert.equal(missed.cards.milk.mastered, false);
  });

  it("marks a hinted test card as needing review", () => {
    const now = 1_700_000_000_000;
    const learned = applyAnswer(createInitialProgress(now), "please", true, now);
    const hinted = markNeedsReview(learned, "please", now + 5_000);
    assert.equal(isDue(hinted.cards.please, now + 5_000), true);
  });

  it("counts mastered cards after repeated success", () => {
    const now = 1_700_000_000_000;
    let state = createInitialProgress(now);
    state = applyAnswer(state, "eat", true, now);
    state = applyAnswer(state, "eat", true, now + 1);
    state = applyAnswer(state, "eat", true, now + 2);
    assert.equal(state.cards.eat.mastered, true);
    assert.ok(masteredCount(state) >= 1);
  });

  it("formats a plain review label", () => {
    const now = 1_700_000_000_000;
    assert.equal(formatReviewLabel(now, now), "Review now");
    assert.equal(formatReviewLabel(now + 10 * 60_000, now), "Review in 10 min");
    assert.equal(formatReviewLabel(now + 24 * 60 * 60_000, now), "Review tomorrow");
  });

  it("picks another due sign after a skip", () => {
    const now = 1_700_000_000_000;
    const state = createInitialProgress(now);
    const first = pickNextSignId(state, now);
    const second = pickNextSignId(state, now, first ?? undefined);
    assert.ok(first);
    assert.ok(second);
    assert.notEqual(first, second);
  });

  it("reports current retention from the last review", () => {
    const now = 1_700_000_000_000;
    const learned = applyAnswer(createInitialProgress(now), "help", true, now);
    const value = currentRetention(
      learned.cards.help.lastReviewedAt,
      learned.cards.help.stabilityMs,
      now,
    );
    assert.equal(value, 1);
    assert.ok(REVIEW_RETENTION < 1);
  });
});
