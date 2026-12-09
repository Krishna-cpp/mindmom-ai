/** Wellness garden: derived from REAL check-ins + local wellness activity. Blooms only ever grow; nothing wilts. */
import { localStore } from "./mock";

const activity = () => localStore<number>("wellness-sessions", 0);
export const recordWellnessSession = () => activity().set(activity().get() + 1);
export const bloomCount = (checkIns: number) => checkIns + activity().get();
