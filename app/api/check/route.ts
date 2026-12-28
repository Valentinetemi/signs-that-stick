import { NextResponse } from "next/server";
import { gradeRecognizedText } from "@/lib/matcher";
import { clientKey, takeRateLimit } from "@/lib/rate-limit";
import { getSignById } from "@/lib/signs";
import {
  hasSignSpeakKey,
  SignSpeakError,
  translateSignVideo,
  uploadInputFile,
} from "@/lib/signspeak";
import { resolvePracticeTarget, validateVideoFile } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limited = takeRateLimit(`check:${clientKey(request)}`, 30, 10 * 60 * 1000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many check requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Send a video clip as form data." }, { status: 400 });
  }

  const signId = String(form.get("signId") ?? "");
  const englishField = String(form.get("english") ?? "");
  const demo = String(form.get("demo") ?? "") === "true";
  const target = resolvePracticeTarget({ signId, english: englishField });
  if (!target.ok) {
    return NextResponse.json({ error: target.error }, { status: target.status });
  }

  const starter = getSignById(target.signId);
  const english = target.custom ? target.english : starter?.english ?? "";
  const synonyms = target.custom
    ? [english]
    : starter?.synonyms ?? [];
  if (!english) {
    return NextResponse.json({ error: "Unknown signId." }, { status: 400 });
  }

  const videoValue = form.get("video");
  const file = videoValue instanceof File ? videoValue : null;

  if (demo) {
    const grade = gradeRecognizedText(english, { english, synonyms });
    return NextResponse.json({
      source: "demo",
      rawEnglish: english,
      correct: grade.correct,
      normalized: grade.normalized,
      note: "Demo result uses sample IRIS text so judges can finish the loop without a webcam.",
    });
  }

  const checkedFile = validateVideoFile(file);
  if (!checkedFile.ok) {
    return NextResponse.json(
      { error: checkedFile.error },
      { status: checkedFile.status },
    );
  }

  if (!hasSignSpeakKey()) {
    return NextResponse.json(
      {
        error:
          "Live recognition needs SIGNSPEAK_API_KEY on the server. Use Demo / Sample Clip to try the loop.",
        configured: false,
      },
      { status: 503 },
    );
  }

  try {
    const bytes = Buffer.from(await checkedFile.file.arrayBuffer());
    const filename = checkedFile.file.name || "clip.webm";
    const mimeType = checkedFile.file.type || "video/webm";
    const fileId = await uploadInputFile(bytes, filename, mimeType);
    const recognized = await translateSignVideo(fileId, english);
    const grade = gradeRecognizedText(recognized.text, { english, synonyms });
    return NextResponse.json({
      source: "iris",
      rawEnglish: grade.rawEnglish,
      correct: grade.correct,
      normalized: grade.normalized,
      translationId: recognized.id,
    });
  } catch (error) {
    if (error instanceof SignSpeakError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status >= 400 && error.status < 600 ? error.status : 502 },
      );
    }
    return NextResponse.json({ error: "Recognition failed." }, { status: 502 });
  }
}
