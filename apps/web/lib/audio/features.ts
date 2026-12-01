/**
 * On-device prosody feature extraction (pure TypeScript, runs in the browser).
 * Input: mono Float32 PCM. Output: the ProsodyFeatures vector — the ONLY thing
 * that leaves the phone. Raw audio is discarded after this runs.
 *
 * Methods (eGeMAPS-inspired, simplified for the browser; see docs/MODEL_CARD.md for error bounds):
 *  - framing: 40 ms frames, 10 ms hop
 *  - energy: frame RMS in dBFS; voiced/silence by adaptive threshold (noise floor + 12 dB)
 *  - pitch: normalised autocorrelation (ACF) peak in 75–500 Hz on voiced frames, with octave-jump guard
 *  - jitter proxy: mean |ΔT0| / mean T0 across consecutive voiced frames (frame-level, not cycle-level)
 *  - shimmer proxy: mean |ΔA| / mean A of frame peak amplitudes on consecutive voiced frames
 *  - pause ratio: fraction of silent frames between first and last voiced frame
 *  - speech-rate proxy: energy-envelope onsets (syllable-like peaks) per voiced second
 *  - spectral centroid & flatness, 13 MFCC means: via Meyda when available (optional `spectral` callback)
 */
import type { ProsodyFeatures } from "@mindmom/shared";

export const EXTRACTOR_VERSION = "mm-prosody-1.0";

export interface SpectralFrame {
  spectralCentroid?: number;
  spectralFlatness?: number;
  mfcc?: number[];
}

export interface ExtractOptions {
  sampleRate: number;
  /** Optional per-frame spectral features (e.g. Meyda.extract). Called on voiced frames only. */
  spectral?: (frame: Float32Array) => SpectralFrame | null;
}

const mean = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const std = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};

function rms(f: Float32Array): number {
  let s = 0;
  for (let i = 0; i < f.length; i++) s += f[i]! * f[i]!;
  return Math.sqrt(s / f.length);
}

/** Normalised autocorrelation pitch estimate; null if not periodic enough. */
export function estimatePitch(frame: Float32Array, sr: number, fmin = 75, fmax = 500): number | null {
  const minLag = Math.floor(sr / fmax);
  const maxLag = Math.min(Math.floor(sr / fmin), frame.length - 1);
  let energy = 0;
  for (let i = 0; i < frame.length; i++) energy += frame[i]! * frame[i]!;
  if (energy < 1e-8) return null;
  let bestLag = -1;
  let best = 0;
  const acf = new Float64Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i + lag < frame.length; i++) s += frame[i]! * frame[i + lag]!;
    acf[lag] = s / energy;
  }
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    const v = acf[lag]!;
    if (v > acf[lag - 1]! && v >= acf[lag + 1]! && v > best) {
      best = v;
      bestLag = lag;
    }
  }
  if (bestLag < 0 || best < 0.45) return null;
  // Octave guard: prefer the shortest lag whose ACF is within 90% of the best (avoids sub-harmonic picks).
  for (let k = 2; k <= 4; k++) {
    const l = Math.round(bestLag / k);
    if (l >= minLag && acf[l]! > 0.9 * best) bestLag = l;
  }
  // Parabolic interpolation around the peak for sub-sample accuracy.
  const a = acf[bestLag - 1] ?? 0, b = acf[bestLag]!, c = acf[bestLag + 1] ?? 0;
  const denom = a - 2 * b + c;
  const shift = denom !== 0 ? (0.5 * (a - c)) / denom : 0;
  return sr / (bestLag + shift);
}

export function extractProsody(pcm: Float32Array, opts: ExtractOptions): ProsodyFeatures {
  const sr = opts.sampleRate;
  const frameLen = Math.round(0.04 * sr);
  const hop = Math.round(0.01 * sr);
  const frames: Float32Array[] = [];
  for (let i = 0; i + frameLen <= pcm.length; i += hop) frames.push(pcm.subarray(i, i + frameLen));
  const durationSec = pcm.length / sr;

  const dbs = frames.map((f) => 20 * Math.log10(Math.max(rms(f), 1e-6)));
  const sorted = [...dbs].sort((x, y) => x - y);
  const noiseFloor = sorted[Math.floor(sorted.length * 0.1)] ?? -60;
  const loud = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  // Voiced if 12 dB over the noise floor, capped at 15 dB below the loud frames (handles near-continuous speech).
  const thresh = Math.max(Math.min(noiseFloor + 12, loud - 15), -55);
  const voicedMask = dbs.map((d) => d > thresh);

  const pitches: number[] = [];
  const pitchByFrame: (number | null)[] = frames.map((f, i) => {
    if (!voicedMask[i]) return null;
    const p = estimatePitch(f, sr);
    if (p) pitches.push(p);
    return p;
  });
  const peaks = frames.map((f) => {
    let m = 0;
    for (let i = 0; i < f.length; i++) m = Math.max(m, Math.abs(f[i]!));
    return m;
  });

  // jitter/shimmer proxies over consecutive pitched frames
  const dT: number[] = [], T: number[] = [], dA: number[] = [], A: number[] = [];
  for (let i = 1; i < frames.length; i++) {
    const p0 = pitchByFrame[i - 1], p1 = pitchByFrame[i];
    if (p0 && p1) {
      dT.push(Math.abs(1 / p1 - 1 / p0));
      T.push(1 / p1);
      dA.push(Math.abs(peaks[i]! - peaks[i - 1]!));
      A.push(peaks[i]!);
    }
  }

  const firstV = voicedMask.indexOf(true);
  const lastV = voicedMask.lastIndexOf(true);
  const span = firstV >= 0 ? voicedMask.slice(firstV, lastV + 1) : [];
  const pauseRatio = span.length ? span.filter((v) => !v).length / span.length : 1;
  const voicedFrames = voicedMask.filter(Boolean).length;
  const voicedRatio = frames.length ? voicedFrames / frames.length : 0;

  // syllable-like onsets: local maxima in smoothed voiced energy, ≥ 3 dB prominence, ≥ 100 ms apart
  const smooth = dbs.map((_, i) => mean(dbs.slice(Math.max(0, i - 2), i + 3)));
  let onsets = 0;
  let lastOnset = -100;
  for (let i = 1; i < smooth.length - 1; i++) {
    if (voicedMask[i] && smooth[i]! > smooth[i - 1]! && smooth[i]! >= smooth[i + 1]! && i - lastOnset >= 10) {
      const localMin = Math.min(...smooth.slice(Math.max(0, i - 10), i));
      if (smooth[i]! - localMin >= 3) {
        onsets++;
        lastOnset = i;
      }
    }
  }
  const voicedSec = voicedFrames * 0.01;

  let centroid: number | null = null, flatness: number | null = null, mfccMean: number[] | null = null;
  if (opts.spectral) {
    const cs: number[] = [], fs: number[] = [], ms: number[][] = [];
    frames.forEach((f, i) => {
      if (!voicedMask[i] || i % 3) return; // subsample for speed
      const s = opts.spectral!(f);
      if (!s) return;
      if (Number.isFinite(s.spectralCentroid)) cs.push(s.spectralCentroid!);
      if (Number.isFinite(s.spectralFlatness)) fs.push(s.spectralFlatness!);
      if (s.mfcc?.length === 13) ms.push(s.mfcc);
    });
    centroid = cs.length ? mean(cs) : null;
    flatness = fs.length ? mean(fs) : null;
    mfccMean = ms.length ? Array.from({ length: 13 }, (_, k) => +mean(ms.map((r) => r[k]!)).toFixed(4)) : null;
  }

  const semis = pitches.length >= 5 ? 12 * Math.log2(quantile(pitches, 0.95) / quantile(pitches, 0.05)) : null;
  const voicedDbs = dbs.filter((_, i) => voicedMask[i]);
  const r = (x: number | null, d = 3) => (x === null || !Number.isFinite(x) ? null : +x.toFixed(d));
  return {
    durationSec: +durationSec.toFixed(2),
    pitchMeanHz: r(pitches.length ? mean(pitches) : null, 1),
    pitchStdHz: r(pitches.length > 1 ? std(pitches) : null, 2),
    pitchRangeSemitones: r(semis, 2),
    voicedRatio: +voicedRatio.toFixed(3),
    pauseRatio: +pauseRatio.toFixed(3),
    speechRateProxy: +(voicedSec > 0 ? onsets / voicedSec : 0).toFixed(3),
    energyMeanDb: +(voicedDbs.length ? mean(voicedDbs) : mean(dbs)).toFixed(2),
    energyStdDb: +std(voicedDbs.length ? voicedDbs : dbs).toFixed(2),
    jitterProxy: r(T.length > 3 ? mean(dT) / mean(T) : null, 4),
    shimmerProxy: r(A.length > 3 ? mean(dA) / mean(A) : null, 4),
    spectralCentroidHz: r(centroid, 1),
    spectralFlatness: r(flatness, 4),
    mfccMean,
    extractorVersion: EXTRACTOR_VERSION,
  };
}

function quantile(a: number[], q: number): number {
  const s = [...a].sort((x, y) => x - y);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}
