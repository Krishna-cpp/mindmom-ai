import { KEYS, read } from "./store";

export const DEFAULT_SETTINGS = { largerText: false, reduceMotion: false, reminders: false, careUpdates: false, revokedContact: false };
export type MomSettings = typeof DEFAULT_SETTINGS;

export function readSettings() {
  return { ...DEFAULT_SETTINGS, ...read<Partial<MomSettings>>(KEYS.settings, {}) };
}

export function applyAccessibility({ largerText, reduceMotion }: Pick<MomSettings, "largerText" | "reduceMotion">) {
  document.documentElement.classList.toggle("mm-larger-text", largerText);
  document.documentElement.classList.toggle("mm-reduced-motion", reduceMotion);
}
