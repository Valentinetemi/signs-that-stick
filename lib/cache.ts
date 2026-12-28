import { createHash } from "node:crypto";
import { normalizeAnswer } from "./matcher";
import { isStarterSignId } from "./signs";

export type CachedVideo = {
  bytes: Buffer;
  mimeType: string;
};

const memory = new Map<string, CachedVideo>();
const inflight = new Map<string, Promise<CachedVideo>>();

export function generationCacheKey(signId: string, english: string): string {
  if (isStarterSignId(signId)) return signId;
  const digest = createHash("sha256")
    .update(normalizeAnswer(english))
    .digest("hex")
    .slice(0, 16);
  return `family-${digest}`;
}

export async function readCachedVideo(key: string): Promise<CachedVideo | null> {
  return memory.get(key) ?? null;
}

export async function writeCachedVideo(
  key: string,
  video: CachedVideo,
): Promise<void> {
  memory.set(key, video);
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
