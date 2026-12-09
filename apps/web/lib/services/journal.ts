/**
 * Journal: MOCK backend. Entries stay on this device only (localStorage), private by default, never shared or uploaded.
 * An encrypted server table is a documented follow-up (docs/INTEGRATION.md).
 */
import { delay, localStore } from "./mock";

export interface JournalEntry { id: string; at: string; text: string; mood?: string; updatedAt?: string }
const store = (motherId?: string) => localStore<JournalEntry[]>(motherId ? `journal:${motherId}` : "journal", []);
export async function list(q = "", mood?: string, motherId?: string) {
  await delay(120);
  return store(motherId)
    .get()
    .filter((e) => (!q || e.text.toLowerCase().includes(q.toLowerCase())) && (!mood || e.mood === mood))
    .sort((a, b) => b.at.localeCompare(a.at));
}
export async function save(e: { id?: string; text: string; mood?: string }, motherId?: string) {
  await delay(120);
  const entries = store(motherId);
  const all = entries.get();
  const now = new Date().toISOString();
  if (e.id && !all.some((entry) => entry.id === e.id)) throw new Error("Journal entry no longer exists");
  const next: JournalEntry[] = e.id
    ? all.map((x) => (x.id === e.id ? { ...x, text: e.text, mood: e.mood, updatedAt: now } : x))
    : [{ id: crypto.randomUUID(), at: now, text: e.text, mood: e.mood }, ...all];
  if (!entries.set(next)) throw new Error("Journal storage is unavailable");
}
export async function remove(id: string, motherId?: string) {
  await delay(120);
  const entries = store(motherId);
  if (!entries.set(entries.get().filter((x) => x.id !== id))) throw new Error("Journal storage is unavailable");
}
