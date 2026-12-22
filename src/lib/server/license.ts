import "server-only";
import { createHash, createHmac, createPrivateKey, createPublicKey, sign, type KeyObject } from "node:crypto";
import { PADDLE_MODE } from "@/lib/paddle";

/**
 * License keys and activation tokens (checkout round).
 *
 * Keys look like KD-XXXX-XXXX-XXXX-XXXX, from 30 characters with nothing that can
 * be misread (no 0, O, 1, I, L or U): about 78 bits. A key is derived from the
 * Paddle transaction ID with LICENSE_KEY_SECRET, so a retried webhook regenerates
 * the same key to email it, and the key itself is never stored (only its hash).
 *
 * Activation tokens are signed with Ed25519 (LICENSE_SIGNING_KEY), so the app can
 * check them offline with the public key.
 */

export const MAX_DEVICES = 3;
export const TOKEN_DAYS = 30;
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export type Env = "live" | "sandbox";
export const ENV: Env = PADDLE_MODE;

function signingKey(): KeyObject {
  const raw = process.env.LICENSE_SIGNING_KEY;
  if (!raw) throw new Error("LICENSE_SIGNING_KEY is not set");
  const text = raw.trim();
  return text.includes("BEGIN")
    ? createPrivateKey(text.replace(/\\n/g, "\n"))
    : createPrivateKey({ key: Buffer.from(text, "base64"), format: "der", type: "pkcs8" });
}

/**
 * The secret keys are derived from: LICENSE_KEY_SECRET, 32 random bytes in base64,
 * one per environment. Separate from the signing key, so rotating or losing that
 * key never changes or exposes a customer's key. It must never change after launch:
 * a changed secret would make every email retry derive a different key.
 */
function derivationSecret(): Buffer {
  const raw = process.env.LICENSE_KEY_SECRET;
  if (!raw) throw new Error("LICENSE_KEY_SECRET is not set");
  const secret = Buffer.from(raw.trim(), "base64");
  if (secret.length < 32) throw new Error("LICENSE_KEY_SECRET must be at least 32 bytes (base64)");
  return secret;
}

/** The license key for a Paddle transaction: the same every time for the same transaction. */
export function deriveKey(transactionId: string, env: Env = ENV): string {
  const mac = createHmac("sha256", derivationSecret()).update(`${env}:${transactionId}`).digest();
  let n = BigInt(`0x${mac.subarray(0, 16).toString("hex")}`);
  let chars = "";
  for (let i = 0; i < 16; i++) {
    chars += ALPHABET[Number(n % BigInt(30))];
    n /= BigInt(30);
  }
  return `KD-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 16)}`;
}

/** A key as typed or pasted, in its canonical form, or null if it can't be one. */
export function normalizeKey(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 64) return null;
  let s = input.toUpperCase().replace(/[\s-]/g, "");
  if (s.startsWith("KD")) s = s.slice(2);
  if (s.length !== 16 || [...s].some((c) => !ALPHABET.includes(c))) return null;
  return `KD-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}`;
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const hashKey = (canonicalKey: string) => sha256(canonicalKey);

/** The app's anonymous device ID: 8 to 128 characters of letters, digits, - and _. Stored only as a hash. */
export function deviceHash(input: unknown): string | null {
  if (typeof input !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(input)) return null;
  return sha256(`device:${input}`);
}

const b64url = (b: Buffer) => b.toString("base64url");

/**
 * The activation token (contract: docs/decisions.md, "License API contract"; test vector:
 * docs/license-test-vector.json): base64url(JSON payload) + "." + base64url(Ed25519 signature
 * of the payload part, i.e. of the base64url text, not of the decoded JSON). The payload names the license, the device (its hash), the
 * Paddle environment and when the token expires; the app re-validates online before
 * that, and works offline until then.
 */
export function activationToken(licenseId: string, device: string, now = new Date()) {
  const iat = Math.floor(now.getTime() / 1000);
  const payload = { v: 1, lic: licenseId, dev: device, env: ENV, max: MAX_DEVICES, iat, exp: iat + TOKEN_DAYS * 86_400 };
  const body = b64url(Buffer.from(JSON.stringify(payload)));
  const sig = sign(null, Buffer.from(body), signingKey());
  return { token: `${body}.${b64url(sig)}`, expiresAt: new Date(payload.exp * 1000).toISOString() };
}

/**
 * The public half of LICENSE_SIGNING_KEY for GET /api/license/public-key: the raw 32-byte
 * Ed25519 key, base64url (no padding). Public by design: it checks signatures, never makes them.
 */
export function publicKeyB64url(key: KeyObject = signingKey()): string {
  const spki = createPublicKey(key).export({ format: "der", type: "spki" });
  // An Ed25519 SPKI is a fixed 12-byte header followed by the 32-byte key.
  return b64url(spki.subarray(spki.length - 32));
}
