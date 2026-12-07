import "server-only";
import { NextResponse } from "next/server";
import { deviceHash, normalizeKey, sha256 } from "./license";
import type { LicenseResult } from "./licenseStore";
import { allow, callerOf } from "./rateLimit";

/** Per minute: per caller address, and per key. */
const PER_CALLER = 20;
const PER_KEY = 10;

const STATUS: Record<string, number> = { invalid_request: 400, invalid_key: 404, revoked: 403, device_limit: 409, not_activated: 404, rate_limited: 429, unavailable: 503 };

function reply(body: LicenseResult | { ok: false; error: string }) {
  const status = body.ok ? 200 : (STATUS[body.error] ?? 400);
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * The shared shape of the three license endpoints: JSON in with exactly a key
 * and an anonymous device ID, rate limits, then the action. Nothing else is
 * read from the request, and nothing else is stored.
 */
export async function handleLicense(req: Request, action: "activate" | "deactivate" | "validate", run: (key: string, device: string) => Promise<LicenseResult>) {
  if (!allow(`${action}:ip:${callerOf(req)}`, PER_CALLER)) return reply({ ok: false, error: "rate_limited" });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return reply({ ok: false, error: "invalid_request" });
  }
  const { key: rawKey, deviceId } = (body ?? {}) as { key?: unknown; deviceId?: unknown };
  const key = normalizeKey(rawKey);
  const device = deviceHash(deviceId);
  if (!key || !device) return reply({ ok: false, error: key ? "invalid_request" : "invalid_key" });
  if (!allow(`${action}:key:${sha256(key)}`, PER_KEY)) return reply({ ok: false, error: "rate_limited" });
  try {
    return reply(await run(key, device));
  } catch (err) {
    console.error(`[license] ${action} failed`, err instanceof Error ? err.message : err);
    return reply({ ok: false, error: "unavailable" });
  }
}
