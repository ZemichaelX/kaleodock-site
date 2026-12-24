import { NextResponse } from "next/server";
import { ENV, publicKeyB64url } from "@/lib/server/license";

/**
 * GET /api/license/public-key: the key that checks activation tokens, derived from
 * LICENSE_SIGNING_KEY (contract: docs/decisions.md, "License API contract").
 *
 *   200 { alg: "Ed25519", env: "live" | "sandbox", publicKey }   publicKey: the raw 32-byte key, base64url
 *   503 { ok: false, error: "unavailable" }                      no signing key on this deployment
 *
 * Production serves the live key, previews the sandbox one. Public by design, so it answers
 * before launch too.
 */
export const dynamic = "force-dynamic";

export function GET() {
  try {
    return NextResponse.json({ alg: "Ed25519", env: ENV, publicKey: publicKeyB64url() }, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (err) {
    console.error("[license] public key", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
