import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answersMatch, gradeRecognizedText, normalizeAnswer } from "../lib/matcher";
import { getSignById } from "../lib/signs";

describe("normalized synonym matcher", () => {
  it("strips case and punctuation", () => {
    assert.equal(normalizeAnswer("Thank you!"), "thank you");
    assert.equal(normalizeAnswer("  HOW ARE YOU?? "), "how are you");
  });

  it("accepts natural variations of a starter sign", () => {
    const thanks = getSignById("thank-you");
    assert.ok(thanks);
    assert.equal(answersMatch("Thanks.", thanks), true);
    assert.equal(answersMatch("THANK YOU", thanks), true);
    assert.equal(answersMatch("please", thanks), false);
  });

  it("matches a phrase inside a longer IRIS sentence", () => {
    const water = getSignById("water");
    assert.ok(water);
    assert.equal(answersMatch("I want water now", water), true);
  });

  it("always keeps the raw English text", () => {
    const hello = getSignById("hello");
    assert.ok(hello);
    const grade = gradeRecognizedText("Hi there!", hello);
    assert.equal(grade.rawEnglish, "Hi there!");
    assert.equal(grade.correct, true);
  });

  it("grades a custom family phrase", () => {
    const grade = gradeRecognizedText("Snack time.", {
      english: "Snack time",
      synonyms: ["snack time"],
    });
    assert.equal(grade.correct, true);
  });
});
