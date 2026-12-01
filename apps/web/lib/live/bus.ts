/**
 * In-process pub/sub for Server-Sent Events. Single-node prototype; in
 * production swap for Postgres LISTEN/NOTIFY or Redis without changing callers.
 */
import { EventEmitter } from "node:events";
import type { LiveEvent } from "@mindmom/shared";

const g = globalThis as unknown as { __mmBus?: EventEmitter };
const bus = g.__mmBus ?? new EventEmitter();
bus.setMaxListeners(200);
g.__mmBus = bus;

export function publish(e: LiveEvent): void {
  bus.emit("event", e);
}

export function subscribe(fn: (e: LiveEvent) => void): () => void {
  bus.on("event", fn);
  return () => bus.off("event", fn);
}
