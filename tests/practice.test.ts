import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addFamilySign, emptyFamilyState, familySignToPractice } from "../lib/family";
import { MOMENTS, signsForMoment } from "../lib/moments";
import { hintMarksReview, practiceMode, shouldShowDemoVideo } from "../lib/practice";
import { applyAnswer, createCard } from "../lib/scheduler";
import { createInitialProgress } from "../lib/scheduler";

describe("Learn versus Test mode", () => {
  it("shows the demo on a first encounter", () => {
    const card = createCard("hello", Date.now());
    assert.equal(practiceMode(card), "learn");
    assert.equal(shouldShowDemoVideo("learn", false), true);
  });

  it("hides the demo after a sign has been passed once", () => {
    const now = Date.now();
    const learned = applyAnswer(createInitialProgress(now), "hello", true, now);
    assert.equal(practiceMode(learned.cards.hello), "test");
    assert.equal(shouldShowDemoVideo("test", false), false);
    assert.equal(shouldShowDemoVideo("test", true), true);
  });

  it("marks a hinted test card for review", () => {
    assert.equal(hintMarksReview("test", true), true);
    assert.equal(hintMarksReview("learn", true), false);
  });
});

describe("family moments", () => {
  it("keeps 5 to 8 signs in each named moment", () => {
    for (const moment of MOMENTS) {
      assert.ok(moment.signIds.length >= 5);
      assert.ok(moment.signIds.length <= 8);
      assert.equal(signsForMoment(moment.id).length, moment.signIds.length);
    }
  });

  it("includes the breakfast, bedtime, and feelings examples", () => {
    const breakfast = signsForMoment("breakfast").map((sign) => sign.english);
    const bedtime = signsForMoment("bedtime").map((sign) => sign.english);
    const feelings = signsForMoment("feelings").map((sign) => sign.english);
    assert.ok(breakfast.includes("Good morning"));
    assert.ok(breakfast.includes("Milk"));
    assert.ok(bedtime.includes("Good night"));
    assert.ok(bedtime.includes("I love you"));
    assert.ok(feelings.includes("Hungry"));
    assert.ok(feelings.includes("Are you okay?"));
  });
});

describe("Our family signs", () => {
  it("stores a custom phrase for the same practice loop", () => {
    const added = addFamilySign(emptyFamilyState(), "Snack time", "After school");
    assert.equal(added.error, undefined);
    assert.equal(added.state.signs.length, 1);
    const practice = familySignToPractice(added.state.signs[0]);
    assert.equal(practice.custom, true);
    assert.equal(practice.english, "Snack time");
  });

  it("rejects an empty family phrase", () => {
    const added = addFamilySign(emptyFamilyState(), "   ", "");
    assert.ok(added.error);
  });
});
