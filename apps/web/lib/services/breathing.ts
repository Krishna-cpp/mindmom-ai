export const BREATH_PATTERNS = {
  box: [["in", 4], ["hold", 4], ["out", 4], ["hold", 4]],
  calm: [["in", 4], ["hold", 7], ["out", 8]],
  simple: [["in", 4], ["out", 6]],
} as const;

export type BreathPattern = keyof typeof BREATH_PATTERNS;

export function cycleLength(pattern: BreathPattern) {
  return BREATH_PATTERNS[pattern].reduce((sum: number, [, seconds]) => sum + seconds, 0);
}

export function breathPhase(pattern: BreathPattern, elapsedSeconds: number) {
  const cycle = BREATH_PATTERNS[pattern];
  const seconds = cycleLength(pattern);
  let offset = Math.max(0, Math.floor(elapsedSeconds)) % seconds;
  for (const [phase, duration] of cycle) {
    if (offset < duration) return { phase, secondsLeft: duration - offset };
    offset -= duration;
  }
  return { phase: "in" as const, secondsLeft: 4 };
}
