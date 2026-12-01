/**
 * Field-level envelope encryption (AES-256-GCM, Node crypto — no native deps).
 *
 *   MASTER_KEY (env, 32 bytes) ──wraps──► per-mother data key (DEK, stored wrapped on Mother.dataKeyWrapped)
 *   DEK ──encrypts──► sensitive fields (*Enc columns)
 *
 * "Delete my data" destroys the wrapped DEK, so any ciphertext that survives in
 * backups/logs becomes unrecoverable (crypto-shredding).
 * Format: v1.<iv b64>.<tag b64>.<ciphertext b64>
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const ALG = "aes-256-gcm";

function masterKey(): Buffer {
  const b64 = process.env.MASTER_KEY_B64;
  if (!b64) throw new Error("MASTER_KEY_B64 is not set");
  const key = Buffer.from(b64, "base64");
  if (key.length !== 32) throw new Error("MASTER_KEY_B64 must decode to 32 bytes");
  return key;
}

export function encryptWith(key: Buffer, plaintext: string, aad?: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALG, key, iv);
  if (aad) cipher.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), ct.toString("base64")].join(".");
}

export function decryptWith(key: Buffer, token: string, aad?: string): string {
  const [v, ivB, tagB, ctB] = token.split(".");
  if (v !== "v1" || !ivB || !tagB || ctB === undefined) throw new Error("bad ciphertext format");
  const decipher = createDecipheriv(ALG, key, Buffer.from(ivB, "base64"));
  if (aad) decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(tagB, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(ctB, "base64")), decipher.final()]).toString("utf8");
}

/** Create a fresh per-mother data key; returns it wrapped by the master key. */
export function newWrappedDataKey(): string {
  const dek = randomBytes(32);
  return encryptWith(masterKey(), dek.toString("base64"), "dek");
}

export function unwrapDataKey(wrapped: string): Buffer {
  return Buffer.from(decryptWith(masterKey(), wrapped, "dek"), "base64");
}

/** Convenience: encrypt a field for a mother (AAD binds ciphertext to her id). */
export function sealForMother(wrappedDek: string, motherId: string, plaintext: string): string {
  return encryptWith(unwrapDataKey(wrappedDek), plaintext, motherId);
}

export function openForMother(wrappedDek: string, motherId: string, token: string): string {
  return decryptWith(unwrapDataKey(wrappedDek), token, motherId);
}

export const SHREDDED = "shredded";

/** Shared-device PIN (ASHA mode): scrypt with per-PIN salt. */
export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${scryptSync(pin, salt, 32).toString("base64")}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [saltB, hashB] = stored.split(".");
  if (!saltB || !hashB) return false;
  const expected = Buffer.from(hashB, "base64");
  const got = scryptSync(pin, Buffer.from(saltB, "base64"), 32);
  return got.length === expected.length && timingSafeEqual(got, expected);
}
