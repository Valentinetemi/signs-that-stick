import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POST as checkPost } from "../app/api/check/route";
import { POST as generatePost } from "../app/api/generate/route";
import { GET as statusGet } from "../app/api/status/route";
import { GET as videoGet } from "../app/api/video/[key]/route";
import { resetRateLimits } from "../lib/rate-limit";
import { resolvePracticeTarget, validateVideoFile } from "../lib/validate";

describe("backend route validation", () => {
  it("rejects a missing signId", () => {
    const result = resolvePracticeTarget({});
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 400);
  });

  it("rejects an unknown signId", () => {
    const result = resolvePracticeTarget({ signId: "not-a-sign" });
    assert.equal(result.ok, false);
  });

  it("accepts a starter sign and a family sign with English text", () => {
    const starter = resolvePracticeTarget({ signId: "water" });
    assert.equal(starter.ok, true);
    const family = resolvePracticeTarget({
      signId: "family-abc123",
      english: "Snack time",
    });
    assert.equal(family.ok, true);
  });

  it("rejects a missing or oversized clip", () => {
    assert.equal(validateVideoFile(null).ok, false);
    const huge = new File([new Uint8Array(26 * 1024 * 1024)], "big.webm", {
      type: "video/webm",
    });
    const result = validateVideoFile(huge);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 413);
  });

  it("returns configuration status without a key value", async () => {
    const response = await statusGet();
    const body = (await response.json()) as Record<string, unknown>;
    assert.equal(typeof body.configured, "boolean");
    assert.equal("apiKey" in body, false);
    assert.equal(JSON.stringify(body).includes("s8k_"), false);
  });

  it("rejects generate requests with no signId", async () => {
    resetRateLimits();
    const response = await generatePost(
      new Request("http://localhost/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    assert.equal(response.status, 400);
  });

  it("falls back cleanly when generation has no server key", async () => {
    resetRateLimits();
    const previous = process.env.SIGNSPEAK_API_KEY;
    delete process.env.SIGNSPEAK_API_KEY;
    const response = await generatePost(
      new Request("http://localhost/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signId: "water" }),
      }),
    );
    const body = (await response.json()) as { fallback?: boolean; available?: boolean };
    if (previous) process.env.SIGNSPEAK_API_KEY = previous;
    assert.equal(response.status, 200);
    assert.equal(body.available, false);
    assert.equal(body.fallback, true);
  });

  it("rejects a live check with no clip", async () => {
    resetRateLimits();
    const form = new FormData();
    form.set("signId", "water");
    form.set("demo", "false");
    const response = await checkPost(
      new Request("http://localhost/api/check", {
        method: "POST",
        body: form,
      }),
    );
    assert.equal(response.status, 400);
  });

  it("lets Demo / Sample Clip finish the check loop", async () => {
    resetRateLimits();
    const form = new FormData();
    form.set("signId", "thank-you");
    form.set("english", "Thank you");
    form.set("demo", "true");
    const response = await checkPost(
      new Request("http://localhost/api/check", {
        method: "POST",
        body: form,
      }),
    );
    const body = (await response.json()) as {
      source?: string;
      rawEnglish?: string;
      correct?: boolean;
    };
    assert.equal(response.status, 200);
    assert.equal(body.source, "demo");
    assert.equal(body.rawEnglish, "Thank you");
    assert.equal(body.correct, true);
  });

  it("rejects an unsafe video cache key", async () => {
    const response = await videoGet(new Request("http://localhost/api/video/../secret"), {
      params: Promise.resolve({ key: "../secret" }),
    });
    assert.equal(response.status, 400);
  });
});
