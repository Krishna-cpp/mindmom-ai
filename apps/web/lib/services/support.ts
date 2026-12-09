import { delay } from "./mock";

export async function simulateSupportRequest() {
  await delay();
  return { simulated: true } as const;
}
