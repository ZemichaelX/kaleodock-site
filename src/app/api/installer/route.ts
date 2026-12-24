import { NextResponse } from "next/server";

/**
 * GET /api/installer (launch rehearsal, 23 Dec): whether the installer behind the Download
 * buttons answers (NEXT_PUBLIC_DOWNLOAD_URL, GitHub Releases). /download and /thanks start it in a
 * hidden frame, where a failure can't be seen; they ask here and, if it doesn't answer, say so
 * under Download again instead of a page that says it's downloading while nothing comes.
 *
 *   200 { ok: true }                      the file answers (HEAD, redirects followed)
 *   200 { ok: false, why: "missing" }     it answers with an error (not published, wrong name)
 *   200 { ok: false, why: "unreachable" } no answer within 5 s
 *   200 { ok: true, unchecked: true }     no installer URL in this build (nothing to check)
 *
 * One check a minute per instance, whatever the traffic.
 */
export const dynamic = "force-dynamic";

const URL_ = process.env.NEXT_PUBLIC_DOWNLOAD_URL ?? "";
const KEEP_MS = 60_000;
let last: { at: number; body: Record<string, unknown> } | null = null;

export async function GET() {
  const now = Date.now();
  if (!URL_) return reply({ ok: true, unchecked: true });
  if (last && now - last.at < KEEP_MS) return reply(last.body);
  let body: Record<string, unknown>;
  try {
    const res = await fetch(URL_, { method: "HEAD", redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(5000) });
    body = res.ok ? { ok: true } : { ok: false, why: "missing" };
    if (!res.ok) console.error(`[installer] ${URL_} answered ${res.status}`);
  } catch (err) {
    body = { ok: false, why: "unreachable" };
    console.error(`[installer] ${URL_} didn't answer:`, err instanceof Error ? err.message : err);
  }
  last = { at: now, body };
  return reply(body);
}

function reply(body: Record<string, unknown>) {
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
