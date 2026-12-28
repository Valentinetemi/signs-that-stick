import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeAnswer } from "./matcher";
import { isStarterSignId } from "./signs";

export type CachedVideo = {
  bytes: Buffer;
  mimeType: string;
};

const memory = new Map<string, CachedVideo>();
const inflight = new Map<string, Promise<CachedVideo>>();

function cacheDir(): string {
  return path.join(process.cwd(), ".cache", "generations");
}

export function generationCacheKey(signId: string, english: string): string {
  if (isStarterSignId(signId)) return signId;
  const digest = createHash("sha256")
    .update(normalizeAnswer(english))
    .digest("hex")
    .slice(0, 16);
  return `family-${digest}`;
}

export async function readCachedVideo(key: string): Promise<CachedVideo | null> {
  const hit = memory.get(key);
  if (hit) return hit;
  try {
    const bytes = await readFile(path.join(cacheDir(), `${key}.mp4`));
    const cached = { bytes, mimeType: "video/mp4" };
    memory.set(key, cached);
    return cached;
  } catch {
    return null;
  }
}

export async function writeCachedVideo(
  key: string,
  video: CachedVideo,
): Promise<void> {
  memory.set(key, video);
  try {
    await mkdir(cacheDir(), { recursive: true });
    await writeFile(path.join(cacheDir(), `${key}.mp4`), video.bytes);
  } catch {
    // Disk may be unavailable on hosted runtimes. Memory still avoids repeat jobs.
  }
}

export function getInflight(key: string): Promise<CachedVideo> | undefined {
  return inflight.get(key);
}

export function setInflight(key: string, job: Promise<CachedVideo>): void {
  inflight.set(key, job);
  void job.finally(() => {
    inflight.delete(key);
  });
}

export function clearGenerationCache(): void {
  memory.clear();
  inflight.clear();
}
