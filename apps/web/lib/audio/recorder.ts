"use client";
/**
 * Browser voice check-in recorder.
 *  - getUserMedia → AudioContext; live RMS level (0..1) via AnalyserNode for the breathing orb
 *  - PCM is buffered IN MEMORY ONLY, features are extracted on stop, then the buffer is zeroed
 *  - Meyda (MIT) provides spectral centroid/flatness/MFCC when it loads; otherwise those fields are null
 * Nothing here ever uploads audio. The caller receives ProsodyFeatures only.
 */
import type { ProsodyFeatures } from "@mindmom/shared";
import { extractProsody, type SpectralFrame } from "./features";

export interface VoiceSession {
  stop(): Promise<ProsodyFeatures>;
  cancel(): void;
  setMuted(muted: boolean): void;
}

export async function startVoiceCheckIn(onLevel: (level: number) => void): Promise<VoiceSession> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
  const ctx = new AudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  src.connect(analyser);

  // ScriptProcessor is deprecated but universally supported and fine for a 60–90 s capture.
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  let muted = false;
  proc.onaudioprocess = (e) => {
    if (!muted) chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  };
  src.connect(proc);
  proc.connect(ctx.destination);

  const buf = new Float32Array(analyser.fftSize);
  let raf = 0;
  const tick = () => {
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i]! * buf[i]!;
    if (!muted) onLevel(Math.min(1, Math.sqrt(s / buf.length) * 6));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const teardown = () => {
    cancelAnimationFrame(raf);
    proc.disconnect();
    src.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };

  return {
    setMuted(value) {
      muted = value;
      stream.getAudioTracks().forEach((track) => { track.enabled = !value; });
      if (value) onLevel(0);
    },
    async stop() {
      teardown();
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const pcm = new Float32Array(total);
      let o = 0;
      for (const c of chunks) {
        pcm.set(c, o);
        o += c.length;
        c.fill(0);
      }
      chunks.length = 0;
      const spectral = await loadMeyda(ctx.sampleRate);
      const features = extractProsody(pcm, { sampleRate: ctx.sampleRate, spectral });
      pcm.fill(0); // discard raw audio
      return features;
    },
    cancel() {
      teardown();
      chunks.forEach((c) => c.fill(0));
      chunks.length = 0;
    },
  };
}

async function loadMeyda(sampleRate: number): Promise<((f: Float32Array) => SpectralFrame | null) | undefined> {
  try {
    const mod = await import("meyda");
    const Meyda = (mod as unknown as { default: { extract: (f: string[], s: Float32Array) => Record<string, unknown>; sampleRate: number; bufferSize: number } }).default;
    Meyda.sampleRate = sampleRate;
    return (frame) => {
      // Meyda needs a power-of-two buffer.
      const size = 1 << Math.floor(Math.log2(frame.length));
      Meyda.bufferSize = size;
      const r = Meyda.extract(["spectralCentroid", "spectralFlatness", "mfcc"], frame.subarray(0, size));
      if (!r) return null;
      const binHz = sampleRate / size;
      return {
        spectralCentroid: typeof r.spectralCentroid === "number" ? r.spectralCentroid * binHz : undefined,
        spectralFlatness: r.spectralFlatness as number,
        mfcc: r.mfcc as number[],
      };
    };
  } catch {
    return undefined;
  }
}
