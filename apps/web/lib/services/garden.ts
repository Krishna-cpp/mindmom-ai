/** Wellness garden: derived from REAL check-ins + local wellness activity. Blooms only ever grow; nothing wilts. */
import { localStore } from "./mock";

const activity = (motherId?: string) => localStore<number>(motherId ? `wellness-sessions:${motherId}` : "wellness-sessions", 0);
export function recordWellnessSession(motherId?: string) {
  const sessions = activity(motherId);
  sessions.set(sessions.get() + 1);
}
export const bloomCount = (checkIns: number, motherId?: string) => checkIns + activity(motherId).get();

/** Keep previously seen days as the server's recent-check-in window advances. */
export function rememberGardenDays(motherId: string, days: string[]) {
  const store = localStore<string[]>(`garden-days:${motherId}`, []);
  const observed = [...new Set([...store.get(), ...days])];
  store.set(observed);
  return observed.length;
}
