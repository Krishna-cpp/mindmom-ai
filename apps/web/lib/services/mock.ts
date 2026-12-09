/**
 * The ONLY place mock data lives (docs/FEATURE_STATUS.md lists which features use it).
 * Synthetic personas match the demo: Meera, Ananya, Lakshmi + a clinician, an ASHA worker, a family member, an admin.
 */
export const MOCK_LATENCY_MS = 350;
export const delay = (ms = MOCK_LATENCY_MS) => new Promise((r) => setTimeout(r, ms));

export const PERSONAS = {
  mothers: [
    { key: "meera", name: "Meera", locale: "hi" },
    { key: "ananya", name: "Ananya", locale: "en" },
    { key: "lakshmi", name: "Lakshmi", locale: "kn" },
  ],
  clinician: { name: "Dr. Rao (demo)" },
  asha: { name: "Sunita (demo ASHA)" },
  family: { name: "Kavya (demo family member)" },
  admin: { name: "Admin (demo)" },
} as const;

/** Per-device local store for mock-backed features (journal, wellness activity). Never sent anywhere. */
export function localStore<T>(key: string, initial: T) {
  const k = `mm:${key}`;
  return {
    get(): T {
      try {
        const v = localStorage.getItem(k);
        return v ? (JSON.parse(v) as T) : initial;
      } catch {
        return initial;
      }
    },
    set(v: T) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch {
        return false;
      }
    },
  };
}
