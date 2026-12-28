"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MemoryMeter } from "@/components/MemoryMeter";
import {
  addFamilySign,
  FAMILY_STORAGE_KEY,
  familySignToPractice,
  parseFamilyState,
  removeFamilySign,
  serializeFamilyState,
  type FamilyState,
} from "@/lib/family";
import {
  MOMENTS,
  signsForMoment,
  type MomentId,
} from "@/lib/moments";
import {
  hintMarksReview,
  practiceMode,
  shouldShowDemoVideo,
} from "@/lib/practice";
import {
  applyAnswer,
  dueCount,
  ensureProgress,
  markNeedsReview,
  masteredCount,
  parseProgress,
  pickNextSignId,
  serializeProgress,
  STORAGE_KEY,
  type ProgressState,
} from "@/lib/scheduler";
import type { PracticeSign } from "@/lib/signs";

type StatusPayload = {
  configured: boolean;
};

type GeneratePayload = {
  available?: boolean;
  fallback?: boolean;
  videoUrl?: string;
  error?: string;
  reason?: string;
};

type CheckPayload = {
  source?: string;
  rawEnglish?: string;
  correct?: boolean;
  error?: string;
  note?: string;
};

const MOMENT_TABS: { id: MomentId; label: string }[] = [
  { id: "all", label: "All due" },
  { id: "breakfast", label: "Breakfast" },
  { id: "bedtime", label: "Bedtime" },
  { id: "feelings", label: "Feelings" },
  { id: "family", label: "Our family" },
];

export function PracticeApp() {
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [momentId, setMomentId] = useState<MomentId>("breakfast");
  const [progress, setProgress] = useState<ProgressState>({ cards: {} });
  const [family, setFamily] = useState<FamilyState>({ signs: [] });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hintVisible, setHintVisible] = useState(false);
  const [visitMode, setVisitMode] = useState<"learn" | "test">("learn");
  const [visitNonce, setVisitNonce] = useState(0);
  const [configured, setConfigured] = useState(false);
  const [demoUrl, setDemoUrl] = useState<string | null>(null);
  const [demoFallback, setDemoFallback] = useState<string | null>(null);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [clipBlob, setClipBlob] = useState<Blob | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckPayload | null>(null);
  const [familyEnglish, setFamilyEnglish] = useState("");
  const [familyNote, setFamilyNote] = useState("");
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const familyPractice = useMemo(
    () => family.signs.map(familySignToPractice),
    [family.signs],
  );
  const momentSigns = useMemo(
    () => signsForMoment(momentId, familyPractice),
    [momentId, familyPractice],
  );
  const momentIds = momentSigns.map((sign) => sign.id);
  const activeSign =
    momentSigns.find((sign) => sign.id === activeId) ?? momentSigns[0] ?? null;
  const activeCard = activeSign ? progress.cards[activeSign.id] : undefined;
  const mode = visitMode;
  const showDemo = shouldShowDemoVideo(mode, hintVisible);

  useEffect(() => {
    const storedProgress = parseProgress(window.localStorage.getItem(STORAGE_KEY));
    const storedFamily = parseFamilyState(
      window.localStorage.getItem(FAMILY_STORAGE_KEY),
    );
    const ids = [
      ...signsForMoment("all", storedFamily.signs.map(familySignToPractice)).map(
        (sign) => sign.id,
      ),
    ];
    const loadedAt = Date.now();
    const nextProgress = ensureProgress(storedProgress, loadedAt, ids);
    setNow(loadedAt);
    setFamily(storedFamily);
    setProgress(nextProgress);
    const breakfastIds = signsForMoment("breakfast").map((sign) => sign.id);
    setActiveId(pickNextSignId(nextProgress, loadedAt, undefined, breakfastIds));
    setReady(true);

    void fetch("/api/status")
      .then((response) => response.json())
      .then((payload: StatusPayload) => setConfigured(Boolean(payload.configured)))
      .catch(() => setConfigured(false));
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, serializeProgress(progress));
  }, [progress, ready]);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(FAMILY_STORAGE_KEY, serializeFamilyState(family));
  }, [family, ready]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  function clearAttempt() {
    setHintVisible(false);
    setResult(null);
    setClipBlob(null);
    setDemoMode(false);
    setClipUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }

  useEffect(() => {
    clearAttempt();
    const card = activeSign ? progress.cards[activeSign.id] : undefined;
    setVisitMode(practiceMode(card));
  }, [activeSign?.id, visitNonce]);

  useEffect(() => {
    if (!activeSign || !showDemo) {
      setDemoUrl(null);
      setDemoFallback(null);
      return;
    }
    let cancelled = false;
    setDemoUrl(null);
    setDemoFallback("Loading the ASL demo...");
    void fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        signId: activeSign.id,
        english: activeSign.english,
      }),
    })
      .then(async (response) => {
        const payload = (await response.json()) as GeneratePayload;
        if (cancelled) return;
        if (payload.available && payload.videoUrl) {
          setDemoUrl(payload.videoUrl);
          setDemoFallback(null);
          return;
        }
        setDemoFallback(
          payload.reason ||
            payload.error ||
            "Avatar video is unavailable, so use the how to cue and reference link.",
        );
      })
      .catch(() => {
        if (!cancelled) {
          setDemoFallback(
            "Avatar video is unavailable, so use the how to cue and reference link.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeSign, showDemo]);

  function persistProgress(next: ProgressState) {
    setProgress(next);
  }

  function chooseMoment(nextMoment: MomentId) {
    setMomentId(nextMoment);
    const signs = signsForMoment(nextMoment, familyPractice);
    const ids = signs.map((sign) => sign.id);
    const ensured = ensureProgress(progress, Date.now(), ids);
    persistProgress(ensured);
    setActiveId(pickNextSignId(ensured, Date.now(), undefined, ids) ?? ids[0] ?? null);
    setVisitNonce((value) => value + 1);
  }

  function selectSign(sign: PracticeSign) {
    setActiveId(sign.id);
    setVisitNonce((value) => value + 1);
  }

  async function startCamera() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        await liveVideoRef.current.play();
      }
    } catch {
      setCameraError("Camera access was blocked. Upload a clip or use Demo / Sample Clip.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function startRecording() {
    if (!streamRef.current) await startCamera();
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
      ? "video/webm;codecs=vp8"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType });
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
      setClipBlob(blob);
      setDemoMode(false);
      setClipUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(blob);
      });
    };
    recorder.start();
    setRecording(true);
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  function onUpload(file: File | undefined) {
    if (!file) return;
    setClipBlob(file);
    setDemoMode(false);
    setClipUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  async function loadDemoClip() {
    const response = await fetch("/demo-sample.mp4");
    const blob = await response.blob();
    setClipBlob(blob);
    setDemoMode(true);
    setClipUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(blob);
    });
  }

  async function checkClip() {
    if (!activeSign) return;
    if (!clipBlob && !demoMode) {
      setResult({ error: "Record, upload, or load the demo clip first." });
      return;
    }
    setChecking(true);
    setResult(null);
    try {
      const form = new FormData();
      form.set("signId", activeSign.id);
      form.set("english", activeSign.english);
      form.set("demo", demoMode ? "true" : "false");
      if (clipBlob) {
        form.set("video", clipBlob, demoMode ? "demo-sample.mp4" : "practice.webm");
      }
      const response = await fetch("/api/check", { method: "POST", body: form });
      const payload = (await response.json()) as CheckPayload;
      if (!response.ok) {
        setResult({ error: payload.error || "Check failed." });
        return;
      }
      setResult(payload);
      if (typeof payload.correct === "boolean") {
        persistProgress(applyAnswer(progress, activeSign.id, payload.correct));
      }
    } catch {
      setResult({ error: "Check failed." });
    } finally {
      setChecking(false);
    }
  }

  function goNext() {
    if (!activeSign) return;
    const nextId =
      pickNextSignId(progress, Date.now(), activeSign.id, momentIds) ??
      momentIds.find((id) => id !== activeSign.id) ??
      activeSign.id;
    setActiveId(nextId);
    setVisitNonce((value) => value + 1);
  }

  function revealHint() {
    if (!activeSign) return;
    setHintVisible(true);
    if (hintMarksReview(mode, true)) {
      persistProgress(markNeedsReview(progress, activeSign.id));
    }
  }

  function resetProgress() {
    const resetAt = Date.now();
    const ids = signsForMoment("all", familyPractice).map((sign) => sign.id);
    setNow(resetAt);
    persistProgress(ensureProgress(null, resetAt, ids));
    setVisitMode("learn");
    setVisitNonce((value) => value + 1);
    clearAttempt();
  }

  function submitFamilySign(event: React.FormEvent) {
    event.preventDefault();
    const added = addFamilySign(family, familyEnglish, familyNote);
    if (added.error) {
      setFamilyError(added.error);
      return;
    }
    setFamily(added.state);
    setFamilyEnglish("");
    setFamilyNote("");
    setFamilyError(null);
    const newest = added.state.signs[added.state.signs.length - 1];
    if (newest) {
      const practice = familySignToPractice(newest);
      persistProgress(ensureProgress(progress, Date.now(), [practice.id]));
      setMomentId("family");
      setActiveId(practice.id);
    }
  }

  useEffect(() => () => stopCamera(), []);

  if (!ready) {
    return (
      <main>
        <p>Loading practice...</p>
      </main>
    );
  }

  const due = dueCount(progress, Date.now(), momentIds);
  const mastered = masteredCount(progress, momentIds);

  return (
    <main className="app-shell">
      <header className="hero">
        <p className="eyebrow">IRIS 5 Sign Speak practice</p>
        <h1>Signs that stick</h1>
        <p className="lede">
          Spaced retrieval ASL for hearing family members. Learn a sign, try it,
          check it, and let memory decide when it comes back.
        </p>
        <div className="stats">
          <span>{due} due</span>
          <span>{mastered} mastered</span>
          <button type="button" className="ghost" onClick={resetProgress}>
            Reset progress
          </button>
        </div>
        {!configured && (
          <p className="banner">
            Live IRIS 5 checks need a server key. Demo / Sample Clip still runs
            the full loop with labeled sample results.
          </p>
        )}
      </header>

      <nav className="moment-tabs" aria-label="Family moments">
        {MOMENT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === momentId ? "tab active" : "tab"}
            onClick={() => chooseMoment(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {momentId === "family" && (
        <section className="card family-form">
          <h2>Add a family sign</h2>
          <p>Save a household phrase and an optional note. It stays in this browser.</p>
          <form onSubmit={submitFamilySign}>
            <label>
              English word or phrase
              <input
                value={familyEnglish}
                onChange={(event) => setFamilyEnglish(event.target.value)}
                maxLength={80}
                placeholder="Snack time"
              />
            </label>
            <label>
              Family note (optional)
              <input
                value={familyNote}
                onChange={(event) => setFamilyNote(event.target.value)}
                maxLength={160}
                placeholder="Used when the kids want crackers"
              />
            </label>
            {familyError && <p className="error">{familyError}</p>}
            <button type="submit">Save to Our family</button>
          </form>
        </section>
      )}

      <section className="layout">
        <aside className="card sign-list">
          <h2>{MOMENT_TABS.find((tab) => tab.id === momentId)?.label}</h2>
          <p className="muted">
            {momentId === "all"
              ? "Every starter and family sign that is ready."
              : MOMENTS.find((moment) => moment.id === momentId)?.blurb ||
                "Your household signs."}
          </p>
          {momentSigns.length === 0 && (
            <p>Add a family sign to start this moment.</p>
          )}
          <ul>
            {momentSigns.map((sign) => {
              const card = progress.cards[sign.id];
              return (
                <li key={sign.id}>
                  <button
                    type="button"
                    className={sign.id === activeSign?.id ? "sign-row active" : "sign-row"}
                    onClick={() => selectSign(sign)}
                  >
                    <strong>{sign.english}</strong>
                    {card && <MemoryMeter card={card} now={now} />}
                  </button>
                  {sign.custom && (
                    <button
                      type="button"
                      className="ghost tiny"
                      onClick={() => {
                        setFamily(removeFamilySign(family, sign.id));
                        if (activeId === sign.id) setActiveId(null);
                      }}
                    >
                      Remove
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>

        {activeSign && activeCard && (
          <section className="card practice">
            <p className="eyebrow">{mode === "learn" ? "Learn" : "Test from memory"}</p>
            <h2>{activeSign.english}</h2>
            {activeSign.note && <p className="note">{activeSign.note}</p>}
            <MemoryMeter card={activeCard} now={now} />

            {mode === "test" && !hintVisible && (
              <div className="hidden-demo">
                <p>The demo is hidden. Sign this from memory.</p>
                <button type="button" onClick={revealHint}>
                  Show hint
                </button>
              </div>
            )}

            {showDemo && (
              <div className="demo-block">
                {demoUrl ? (
                  <video src={demoUrl} controls playsInline className="demo-video" />
                ) : (
                  <div className="fallback">
                    <p>{demoFallback}</p>
                    <p>{activeSign.howTo}</p>
                    {activeSign.referenceUrl && (
                      <a href={activeSign.referenceUrl} target="_blank" rel="noreferrer">
                        {activeSign.referenceLabel || "Open ASL reference"}
                      </a>
                    )}
                  </div>
                )}
                {demoUrl && <p className="muted">{activeSign.howTo}</p>}
              </div>
            )}

            <div className="try-block">
              <h3>Try</h3>
              <video
                ref={liveVideoRef}
                className="live-video"
                muted
                playsInline
                autoPlay
              />
              {cameraError && <p className="error">{cameraError}</p>}
              <div className="actions">
                <button type="button" onClick={() => void startCamera()}>
                  Start camera
                </button>
                {!recording ? (
                  <button type="button" onClick={() => void startRecording()}>
                    Record my sign
                  </button>
                ) : (
                  <button type="button" onClick={stopRecording}>
                    Stop recording
                  </button>
                )}
                <label className="file-button">
                  Upload video clip
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(event) => onUpload(event.target.files?.[0])}
                  />
                </label>
                <button type="button" className="demo" onClick={() => void loadDemoClip()}>
                  Demo / Sample Clip
                </button>
              </div>
              {clipUrl && (
                <video src={clipUrl} controls playsInline className="clip-video" />
              )}
              {demoMode && (
                <p className="banner">
                  Demo / Sample Clip is loaded. Check will use labeled sample IRIS
                  text so you can finish the loop.
                </p>
              )}
            </div>

            <div className="check-block">
              <h3>Check</h3>
              <button type="button" onClick={() => void checkClip()} disabled={checking}>
                {checking ? "Checking..." : "Check my sign"}
              </button>
              {result?.error && <p className="error">{result.error}</p>}
              {result && !result.error && (
                <div className={result.correct ? "result good" : "result bad"}>
                  <p>{result.correct ? "Matched the target sign." : "Not a match yet."}</p>
                  <p>
                    Raw IRIS 5 English:{" "}
                    <strong>{result.rawEnglish || "(empty)"}</strong>
                  </p>
                  {result.source === "demo" && (
                    <p className="muted">{result.note}</p>
                  )}
                  <button type="button" onClick={goNext}>
                    Next sign
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
