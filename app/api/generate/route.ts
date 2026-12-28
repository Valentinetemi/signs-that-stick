import { NextResponse } from "next/server";
import {
  generationCacheKey,
  getInflight,
  readCachedVideo,
  setInflight,
  writeCachedVideo,
} from "@/lib/cache";
import { clientKey, takeRateLimit } from "@/lib/rate-limit";
import { getSignById } from "@/lib/signs";
import {
  generateAvatarVideo,
  hasSignSpeakKey,
  SignSpeakError,
} from "@/lib/signspeak";
import { resolvePracticeTarget } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limited = takeRateLimit(`generate:${clientKey(request)}`, 20, 60 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many generation requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  let body: { signId?: string; english?: string };
  try {
    body = (await request.json()) as { signId?: string; english?: string };
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });
  }

  const target = resolvePracticeTarget(body);
  if (!target.ok) {
    return NextResponse.json({ error: target.error }, { status: target.status });
  }

  const english = target.custom
    ? target.english
    : getSignById(target.signId)?.english ?? "";
  if (!english) {
    return NextResponse.json({ error: "Unknown signId." }, { status: 400 });
  }

  const cacheKey = generationCacheKey(target.signId, english);
  const cached = await readCachedVideo(cacheKey);
  if (cached) {
    return NextResponse.json({
      available: true,
      cached: true,
      cacheKey,
      videoUrl: `/api/video/${cacheKey}`,
    });
  }

  if (!hasSignSpeakKey()) {
    return NextResponse.json({
      available: false,
      fallback: true,
      reason: "SIGNSPEAK_API_KEY is not configured.",
    });
  }

  try {
    const pending = getInflight(cacheKey);
    const video =
      pending ??
      (async () => {
        const generated = await generateAvatarVideo(english);
        const stored = { bytes: generated.bytes, mimeType: generated.mimeType };
        await writeCachedVideo(cacheKey, stored);
        return stored;
      })();
    if (!pending) setInflight(cacheKey, video);
    await video;
    return NextResponse.json({
      available: true,
      cached: false,
      cacheKey,
      videoUrl: `/api/video/${cacheKey}`,
    });
  } catch (error) {
    if (error instanceof SignSpeakError) {
      return NextResponse.json(
        { available: false, fallback: true, error: error.message, code: error.code },
        { status: error.status >= 400 && error.status < 600 ? error.status : 502 },
      );
    }
    return NextResponse.json(
      { available: false, fallback: true, error: "Avatar generation failed." },
      { status: 502 },
    );
  }
}
