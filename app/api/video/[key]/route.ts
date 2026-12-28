import { NextResponse } from "next/server";
import { readCachedVideo } from "@/lib/cache";
import { isSafeCacheKey } from "@/lib/validate";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> },
) {
  const { key } = await context.params;
  if (!isSafeCacheKey(key)) {
    return NextResponse.json({ error: "Unknown video." }, { status: 400 });
  }
  const cached = await readCachedVideo(key);
  if (!cached) {
    return NextResponse.json({ error: "Video is not cached yet." }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(cached.bytes), {
    headers: {
      "Content-Type": cached.mimeType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
