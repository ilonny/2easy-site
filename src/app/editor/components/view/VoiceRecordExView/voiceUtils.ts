import {
  MAX_CLIP_MS,
  WAVEFORM_BARS,
} from "../../editor/VoiceRecord/types";

export const pickRecorderMime = (): string => {
  if (typeof MediaRecorder === "undefined") return "";
  // Prefer mp4/aac so Safari (teacher on Mac) can play student clips.
  // Chrome also supports audio/mp4 in recent versions; fall back to webm.
  const candidates = [
    "audio/mp4",
    "audio/aac",
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
};

export const extForMime = (mime: string) => {
  const base = mime.split(";")[0].trim().toLowerCase();
  if (base.includes("webm")) return "webm";
  if (base.includes("ogg")) return "ogg";
  if (base.includes("mp4") || base.includes("m4a") || base.includes("aac")) {
    return "m4a";
  }
  if (base.includes("wav")) return "wav";
  return "webm";
};

export const formatDuration = (ms: number) => {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

/**
 * Downsample amplitudes into WAVEFORM_BARS, then normalize so the loudest
 * bar hits ~1 — quiet takes no longer look like a line of dots.
 */
export const downsamplePeaks = (samples: number[], bars = WAVEFORM_BARS) => {
  if (!samples.length) {
    return Array.from({ length: bars }, () => 0.22);
  }
  const raw: number[] = [];
  const step = samples.length / bars;
  for (let i = 0; i < bars; i++) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let max = 0;
    for (let j = start; j < end && j < samples.length; j++) {
      max = Math.max(max, samples[j]);
    }
    raw.push(max);
  }
  const peak = Math.max(...raw, 0.001);
  // Soft floor so silence still reads as a bar, not a pinprick.
  return raw.map((v) => {
    const n = v / peak;
    return Math.min(1, Math.max(0.18, Math.pow(n, 0.72)));
  });
};

/** Upgrade already-saved sparse peaks for display (legacy clips). */
export const normalizePeaksForDisplay = (peaks: number[], bars = WAVEFORM_BARS) => {
  const src =
    Array.isArray(peaks) && peaks.length
      ? peaks.map((n) => Number(n) || 0)
      : Array.from({ length: bars }, () => 0.22);
  // Resample with linear interpolation so upsampling stays smooth (no plateaus).
  let sampled = src;
  if (src.length !== bars) {
    sampled = [];
    const last = src.length - 1;
    for (let i = 0; i < bars; i++) {
      const pos = (i / Math.max(1, bars - 1)) * last;
      const lo = Math.floor(pos);
      const hi = Math.min(last, lo + 1);
      const t = pos - lo;
      sampled.push((src[lo] ?? 0) * (1 - t) + (src[hi] ?? 0) * t);
    }
  }
  const peak = Math.max(...sampled, 0.001);
  if (peak < 0.35) {
    // Old clips often sit near 0.05–0.15 — boost for readability.
    return sampled.map((v) =>
      Math.min(1, Math.max(0.2, Math.pow(v / peak, 0.65))),
    );
  }
  return sampled.map((v) => Math.min(1, Math.max(0.16, v)));
};

export const clampRecordingMs = (ms: number) =>
  Math.min(Math.max(0, ms), MAX_CLIP_MS);

export const BRAND = "#3F28C6";
export const RECORD_RED = "#E53935";
