// Round 24b: what dirties layout before each forced layout during Scene switches.
// Chrome trace with invalidation tracking and stacks; for each Layout run from script
// (a forced one: it has a stack) over 2 ms, the layout invalidations since the previous
// layout, grouped by reason, node and the invalidating script frame.
// Usage: PORT=3411 [Q=&checkout=1] [GL=1] node forced-why.js
const { chromium } = require("playwright");
(async () => {
  const gl = !!process.env.GL;
  const b = await chromium.launch(gl ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } : {});
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await p.route("**/api.open-meteo.com/**", (x) => x.abort());
  await p.goto(`http://localhost:${process.env.PORT || 3411}/${gl ? "?glassdebug&glassguard=off" : "?nogl=1"}${process.env.Q || ""}`, { waitUntil: "load" });
  await p.waitForTimeout(3000);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  await p.waitForTimeout(2000);
  const events = [];
  cdp.on("Tracing.dataCollected", (d) => events.push(...d.value));
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { categories: "devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking,disabled-by-default-devtools.timeline.stack", transferMode: "ReportEvents" });
  for (const k of [1, 2, 3, 4, 5, 6, 7, 0]) { await p.keyboard.press(`Alt+${k}`); await p.waitForTimeout(1500); }
  await cdp.send("Tracing.end");
  await done;
  const fr = (s) => (s || []).slice(0, 4).map((f) => `${f.functionName || "?"}@${(f.url || "").split("/").pop()}:${f.lineNumber}:${f.columnNumber}`).join(" < ");
  const lay = events.filter((e) => e.name === "Layout" && e.ph === "X").sort((a, z) => a.ts - z.ts);
  const inv = events.filter((e) => e.name === "LayoutInvalidationTracking" || e.name === "StyleRecalcInvalidationTracking" || e.name === "ScheduleStyleInvalidationTracking").sort((a, z) => a.ts - z.ts);
  const agg = {};
  let prev = 0, forced = 0, forcedMs = 0;
  for (const l of lay) {
    const st = l.args?.beginData?.stackTrace;
    const ms = l.dur / 1000;
    if (st && ms > 2) {
      forced++; forcedMs += ms;
      const reader = fr(st);
      const causes = inv.filter((e) => e.ts > prev && e.ts < l.ts);
      const seen = new Set();
      for (const e of causes) {
        const d = e.args?.data || {};
        const k = `${e.name.replace("InvalidationTracking", "")} ${d.reason || d.changedAttribute || d.changedClass || d.changedId || ""} @ ${(d.nodeName || "").slice(0, 60)} | ${fr(d.stackTrace)}`;
        if (seen.has(k)) continue; seen.add(k);
        const a = (agg[k] ||= { n: 0, ms: 0, readers: new Set() }); a.n++; a.ms += ms; a.readers.add(reader.slice(0, 80));
      }
      console.log(`forced ${ms.toFixed(1)} ms by ${reader.slice(0, 160)} | ${causes.length} invalidations`);
    }
    prev = l.ts + l.dur;
  }
  console.log(`\n${forced} forced layouts over 2 ms, ${Math.round(forcedMs)} ms`);
  for (const [k, a] of Object.entries(agg).sort((x, z) => z[1].n - x[1].n).slice(0, 30)) console.log(`${String(a.n).padStart(3)}x ${k.slice(0, 300)}`);
  await b.close();
})();
