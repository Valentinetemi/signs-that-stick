const API_BASE = "https://api.sign-speak.com/v1";
const FILE_POLL_MS = 1000;
const JOB_POLL_MS = 1500;
const FILE_TIMEOUT_MS = 45_000;
const JOB_TIMEOUT_MS = 120_000;

export class SignSpeakError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function apiKey(): string {
  const key = process.env.SIGNSPEAK_API_KEY?.trim();
  if (!key) {
    throw new SignSpeakError(
      "SIGNSPEAK_API_KEY is not configured on the server.",
      503,
      "missing_server_key",
    );
  }
  return key;
}

export function hasSignSpeakKey(): boolean {
  return Boolean(process.env.SIGNSPEAK_API_KEY?.trim());
}

function authHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set("Authorization", `Bearer ${apiKey()}`);
  return headers;
}

async function readError(response: Response): Promise<SignSpeakError> {
  let code = "api_error";
  let message = `Sign Speak request failed with status ${response.status}.`;
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    if (body.error?.code) code = body.error.code;
    if (body.error?.message) message = body.error.message;
  } catch {
    // Keep the status based message when the body is not JSON.
  }
  return new SignSpeakError(message, response.status, code);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function uploadInputFile(
  bytes: Buffer,
  filename: string,
  mimeType: string,
): Promise<string> {
  const form = new FormData();
  form.append("purpose", "input");
  form.append("file", new Blob([new Uint8Array(bytes)], { type: mimeType }), filename);

  const response = await fetch(`${API_BASE}/files`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!response.ok) throw await readError(response);
  const file = (await response.json()) as { id: string; status: string };
  return waitForReadyFile(file.id);
}

async function waitForReadyFile(fileId: string): Promise<string> {
  const started = Date.now();
  while (Date.now() - started < FILE_TIMEOUT_MS) {
    const response = await fetch(`${API_BASE}/files/${fileId}`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw await readError(response);
    const file = (await response.json()) as {
      status: string;
      error?: { message?: string };
    };
    if (file.status === "ready") return fileId;
    if (file.status === "rejected") {
      throw new SignSpeakError(
        file.error?.message || "The uploaded clip was rejected.",
        422,
        "unsupported_media",
      );
    }
    await sleep(FILE_POLL_MS);
  }
  throw new SignSpeakError("Timed out waiting for the uploaded clip.", 504, "timeout");
}

type TranslationJob = {
  id: string;
  status: string;
  text?: string | null;
  error?: { message?: string; code?: string } | null;
};

export async function translateSignVideo(
  fileId: string,
  hint: string,
): Promise<{ id: string; text: string }> {
  const response = await fetch(`${API_BASE}/sign/translations`, {
    method: "POST",
    headers: authHeaders({
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    }),
    body: JSON.stringify({
      model: "iris.5.glance",
      input: { file_id: fileId },
      hint,
      response_format: "json",
    }),
  });
  if (!response.ok) throw await readError(response);
  const created = (await response.json()) as TranslationJob;
  const finished = await pollTranslation(created.id);
  return { id: finished.id, text: finished.text ?? "" };
}

async function pollTranslation(id: string): Promise<TranslationJob> {
  const started = Date.now();
  while (Date.now() - started < JOB_TIMEOUT_MS) {
    const response = await fetch(`${API_BASE}/sign/translations/${id}`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw await readError(response);
    const job = (await response.json()) as TranslationJob;
    if (job.status === "completed") return job;
    if (job.status === "failed" || job.status === "canceled") {
      throw new SignSpeakError(
        job.error?.message || "Recognition did not finish.",
        502,
        job.error?.code || "processing_failed",
      );
    }
    await sleep(JOB_POLL_MS);
  }
  throw new SignSpeakError("Timed out waiting for recognition.", 504, "timeout");
}

type GenerationJob = {
  id: string;
  status: string;
  output?: { url?: string; mime_type?: string } | null;
  error?: { message?: string; code?: string } | null;
};

export async function generateAvatarVideo(text: string): Promise<{
  id: string;
  bytes: Buffer;
  mimeType: string;
}> {
  const response = await fetch(`${API_BASE}/sign/generations`, {
    method: "POST",
    headers: authHeaders({
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    }),
    body: JSON.stringify({
      model: "slg.3.md",
      input: { text },
      avatar: "default-female",
    }),
  });
  if (!response.ok) throw await readError(response);
  const created = (await response.json()) as GenerationJob;
  const finished = await pollGeneration(created.id);
  const url = finished.output?.url;
  if (!url) {
    throw new SignSpeakError("Generation finished without a video.", 502, "missing_output");
  }
  const video = await fetch(url);
  if (!video.ok) {
    throw new SignSpeakError("Could not download the generated video.", 502, "download_failed");
  }
  const bytes = Buffer.from(await video.arrayBuffer());
  return {
    id: finished.id,
    bytes,
    mimeType: finished.output?.mime_type || "video/mp4",
  };
}

async function pollGeneration(id: string): Promise<GenerationJob> {
  const started = Date.now();
  while (Date.now() - started < JOB_TIMEOUT_MS) {
    const response = await fetch(`${API_BASE}/sign/generations/${id}`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw await readError(response);
    const job = (await response.json()) as GenerationJob;
    if (job.status === "completed") return job;
    if (job.status === "failed" || job.status === "canceled") {
      throw new SignSpeakError(
        job.error?.message || "Avatar generation did not finish.",
        502,
        job.error?.code || "processing_failed",
      );
    }
    await sleep(JOB_POLL_MS);
  }
  throw new SignSpeakError("Timed out waiting for avatar generation.", 504, "timeout");
}
