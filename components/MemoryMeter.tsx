"use client";

import {
  currentRetention,
  forgettingCurve,
  formatReviewLabel,
  REVIEW_RETENTION,
} from "@/lib/memory";
import type { CardProgress } from "@/lib/scheduler";

type MemoryMeterProps = {
  card: CardProgress;
  now?: number;
};

export function MemoryMeter({ card, now = Date.now() }: MemoryMeterProps) {
  const width = 168;
  const height = 44;
  const pad = 4;
  const horizon = Math.max(card.intervalMs || card.stabilityMs, card.stabilityMs, 1);
  const points = forgettingCurve(card.stabilityMs, horizon * 1.15, 28);
  const elapsed = card.lastReviewedAt ? Math.max(0, now - card.lastReviewedAt) : 0;
  const retentionNow = currentRetention(card.lastReviewedAt, card.stabilityMs, now);

  const xFor = (t: number) => pad + ((width - pad * 2) * t) / (horizon * 1.15);
  const yFor = (value: number) => pad + (height - pad * 2) * (1 - value);

  const path = points
    .map((point, index) => {
      const command = index === 0 ? "M" : "L";
      return `${command}${xFor(point.t).toFixed(1)} ${yFor(point.retention).toFixed(1)}`;
    })
    .join(" ");

  const markerX = xFor(Math.min(elapsed, horizon * 1.15));
  const markerY = yFor(retentionNow);
  const thresholdY = yFor(REVIEW_RETENTION);
  const label = formatReviewLabel(card.dueAt, now);

  return (
    <div className="memory-meter">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        role="img"
        aria-label={`Predicted retention curve. ${label}`}
      >
        <line
          x1={pad}
          x2={width - pad}
          y1={thresholdY}
          y2={thresholdY}
          className="memory-threshold"
        />
        <path d={path} className="memory-curve" />
        <circle cx={markerX} cy={markerY} r="3.2" className="memory-now" />
      </svg>
      <p>{label}</p>
    </div>
  );
}
