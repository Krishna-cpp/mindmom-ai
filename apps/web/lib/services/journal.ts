/**
 * Journal: MOCK backend. Entries stay on this device only (localStorage), private by default, never shared or uploaded.
 * An encrypted server table is a documented follow-up (docs/INTEGRATION.md).
 */
import { delay, localStore } from "./mock";

export interface JournalEntry { id: string; at: string; text: string; mood?: string; updatedAt?: string }
const store = () => localStore<JournalEntry[]>("journal", []);
export async function list(q = "", mood?: string) {
  await delay(120);
  return store()
    .get()
    .filter((e) => (!q || e.text.toLowerCase().includes(q.toLowerCase())) && (!mood || e.mood === mood))
    .sort((a, b) => b.at.localeCompare(a.at));
}
export async function save(e: { id?: string; text: string; mood?: string }) {
  await delay(120);
  const all = store().get();
  const now = new Date().toISOString();
  const next: JournalEntry[] = e.id
    ? all.map((x) => (x.id === e.id ? { ...x, text: e.text, mood: e.mood, updatedAt: now } : x))
    : [{ id: crypto.randomUUID(), at: now, text: e.text, mood: e.mood }, ...all];
  store().set(next);
}
export async function remove(id: string) {
  await delay(120);
  store().set(store().get().filter((x) => x.id !== id));
}
