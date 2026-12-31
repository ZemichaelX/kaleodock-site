import { after } from "next/server";
import { parseCount } from "@/lib/countEvents";
import { LAUNCHED } from "@/lib/launch";
import { sendToAmplitude } from "@/lib/server/amplitude";
import { allow, callerOf } from "@/lib/server/rateLimit";

/**
 * POST /api/count (30 Dec): a visit's events from our own pages (lib/count.ts), on to Amplitude.
 *
 * The answer is always 204, sent before Amplitude is asked, so a page never waits. Only what is on
 * the list (lib/countEvents.ts) goes on, with the country Vercel works out. The caller's address is
 * used for the rate limit, in memory, and is neither stored nor sent.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 8_000;
const PER_MINUTE = 60;
const ROBOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|curl|wget|python/i;
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!process.env.AMPLITUDE_API_KEY) return done();
  const origin = req.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== req.headers.get("host")) return done();
  const testing = Boolean(process.env.KD_TEST_AMPLITUDE_API);
  if (!testing && ROBOT.test(req.headers.get("user-agent") ?? "bot")) return done();
  if (req.headers.get("sec-gpc") === "1" || req.headers.get("dnt") === "1") return done();
  if (!allow(`count:ip:${callerOf(req)}`, PER_MINUTE)) return done();
  let body;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BYTES) return done();
    body = parseCount(JSON.parse(raw));
  } catch {
    return done();
  }
  if (!body?.events.length) return done();

  const now = Date.now();
  const cc = req.headers.get("x-vercel-ip-country") ?? "";
  const country = /^[A-Z]{2}$/.test(cc) ? cc : undefined;
  const { visit, start, source, device, windows } = body;
  const about = { source, device, windows, launched: LAUNCHED ? "yes" : "no", ...(country ? { country } : {}) };
  const events = body.events.map((e) => ({
    event_type: e.n,
    device_id: visit,
    // One visit is one session. A clock that is days off gets none, or it would sit in the wrong year.
    ...(Math.abs(now - start) < 172_800_000 ? { session_id: start } : {}),
    insert_id: `${visit}-${e.seq}`,
    time: now - e.ago,
    country,
    event_properties: { page: e.p, ...about, ...e.v },
    user_properties: about,
  }));
  after(() => sendToAmplitude(events));
  return done();
}
