#!/usr/bin/env node
/**
 * Readable summary of one or more contrast reports (scripts/contrast/run.mjs).
 *
 *   node scripts/contrast/summary.mjs <dir|report.json>... [--out=dir] [--top=50] [--no-fail]
 *
 * Merges every report.json found under the given paths (CI downloads one per shard),
 * writes <out>/report.json and <out>/summary.md, prints the summary and exits 1 when
 * anything failed. run.mjs uses renderSummary() for its own shard.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const launchName = (l) => (l ? "launched" : "pre-launch");
/** "scene Desktop to Focus @150ms" -> "scene Desktop to Focus"; "scroll y=1200 @settled" -> "scroll". */
export const stateGroup = (s) => (s.startsWith("scroll ") ? "scroll" : s.startsWith("first paint") ? "first paint" : s.replace(/ @.*$/, ""));
/** Live numbers (a timer, a clock) change an element's label every frame: group them as one. */
export const norm = (s) => String(s ?? "").replace(/\d+/g, "#");
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const r2 = (x) => (Math.round(x * 100) / 100).toFixed(2);

export function renderSummary(reports, { top = 50 } = {}) {
  const jobs = reports.flatMap((r) => r.jobs);
  const fails = reports.flatMap((r) => r.failures);
  const overflow = reports.flatMap((r) => r.overflow);
  const frames = jobs.reduce((a, j) => a + j.frames, 0);
  const measured = jobs.reduce((a, j) => a + j.measured, 0);
  const ex = { hidden: 0, faded: 0, offscreen: 0, occluded: 0, cut: 0, notPainted: 0, crossfade: 0, fading: 0, inactive: 0 };
  for (const j of jobs) for (const k of Object.keys(ex)) ex[k] += j.excluded?.[k] ?? 0;

  // One row per element and state, keeping its worst frame.
  const uniq = new Map();
  for (const f of fails) {
    const key = [f.route, f.size, f.theme, f.launched, f.nogl, stateGroup(f.state), norm(f.sel), norm(f.text)].join("|");
    const u = uniq.get(key);
    if (!u) uniq.set(key, { ...f, frames: 1 });
    else {
      u.frames++;
      if (f.ratio < u.ratio) Object.assign(u, { ...f, frames: u.frames, crop: f.crop || u.crop });
    }
  }
  const rows = [...uniq.values()];

  const L = [];
  L.push("# Contrast and overflow check");
  L.push("");
  if (!jobs.length || !measured) L.push(`**Nothing was judged (${jobs.length} jobs, ${measured} measurements): this run fails.**`, "");
  L.push(`${jobs.length} jobs, ${frames} frames, ${measured} text and icon measurements. ` + `**${fails.length} failing measurements** (${rows.length} element and state pairs), **${overflow.length} sideways-scroll failures**` + (jobs.some((j) => j.error) ? `, **${jobs.filter((j) => j.error).length} jobs errored**` : "") + ".");
  L.push("");
  L.push(`Not measured (summed over frames): ${ex.hidden} hidden, ${ex.faded} faded below 10% opacity, ${ex.offscreen} outside the viewport or clipped, ${ex.cut} cut by the window's edge to under half their height (judged in the frames where they are whole; one never judged fails, NOT JUDGED), ${ex.occluded} covered by another element, ${ex.notPainted} with no ink on screen; ${ex.crossfade} failing measurements over the hero in the middle of its wallpaper's crossfade (25% to 75%), not counted; ${ex.fading} failing measurements of text in a panel fading in or out as a whole, and ${ex.inactive} in disabled controls, not counted.`);
  L.push("");

  // By route and launch state and theme.
  L.push("## Failing elements by route");
  L.push("");
  L.push("Unique element and state pairs that fall below their ratio at least once (all sizes).");
  L.push("");
  const routes = [...new Set(jobs.map((j) => j.route))];
  const cols = [
    [false, "light"],
    [false, "dark"],
    [true, "light"],
    [true, "dark"],
  ];
  L.push(`| Route | ${cols.map(([l, t]) => `${launchName(l)} ${t}`).join(" | ")} | Worst |`);
  L.push(`|---|${cols.map(() => "---:").join("|")}|---:|`);
  for (const route of routes) {
    const rr = rows.filter((r) => r.route === route);
    const worst = rr.reduce((m, r) => Math.min(m, r.ratio), Infinity);
    L.push(`| ${route} | ${cols.map(([l, t]) => rr.filter((r) => r.launched === l && r.theme === t).length).join(" | ")} | ${rr.length ? r2(worst) : "-"} |`);
  }
  L.push("");

  // By state group.
  const groups = new Map();
  for (const r of rows) {
    const g = stateGroup(r.state).replace(/^scene .*/, "scene switches").replace(/^pick .*/, "wallpaper picks").replace(/ (open|closing)$/, "");
    const x = groups.get(g) || { n: 0, worst: Infinity, routes: new Set() };
    x.n++;
    x.worst = Math.min(x.worst, r.ratio);
    x.routes.add(r.route);
    groups.set(g, x);
  }
  if (groups.size) {
    L.push("## Failing elements by state");
    L.push("");
    L.push("| State | Element and state pairs | Worst | Routes |");
    L.push("|---|---:|---:|---|");
    for (const [g, x] of [...groups].sort((a, b) => b[1].n - a[1].n)) L.push(`| ${esc(g)} | ${x.n} | ${r2(x.worst)} | ${[...x.routes].slice(0, 6).join(", ")}${x.routes.size > 6 ? ", ..." : ""} |`);
    L.push("");
  }

  // The worst elements: one row per element across states and sizes.
  const byEl = new Map();
  for (const r of rows) {
    const k = [r.route, norm(r.sel), norm(r.text)].join("|");
    const x = byEl.get(k);
    if (!x) byEl.set(k, { ...r, pairs: 1, where: new Set([`${r.size} ${r.theme} ${launchName(r.launched)}`]) });
    else {
      x.pairs++;
      x.where.add(`${r.size} ${r.theme} ${launchName(r.launched)}`);
      if (r.ratio < x.ratio) Object.assign(x, { ...r, pairs: x.pairs, where: x.where, crop: r.crop || x.crop });
    }
  }
  const worst = [...byEl.values()].sort((a, b) => a.ratio / a.required - b.ratio / b.required).slice(0, top);
  if (worst.length) {
    L.push(`## Worst ${worst.length} elements`);
    L.push("");
    L.push("Each element once, at its worst frame. Ratio is ink against the 10th percentile worst background pixel within 3 px of its glyphs. '(px n)' marks a frame where the glyph pixels read at n:1 although the computed ink does not (a paint that lags the style, usually mid-load): check the crop.");
    L.push("");
    L.push("| # | Ratio | Needs | Element | Text | Page | Worst at | State, frame | Ink on bg | Fails in |");
    L.push("|---:|---:|---:|---|---|---|---|---|---|---|");
    worst.forEach((r, i) => {
      const crop = r.crop ? ` ([crop](${r.crop}))` : "";
      L.push(`| ${i + 1} | ${r2(r.ratio)}${r.mismatch || (r.kind === "text" && r.pxRatio >= r.required * 1.5) ? " (px " + r2(r.pxRatio) + ")" : ""} | ${r.required} | \`${esc(r.sel)}\` ${r.kind === "icon" ? "(icon)" : `(${r.px}px${r.weight >= 600 ? " " + r.weight : ""})`} | ${esc(r.text)} | ${r.route}${r.nogl ? " (CSS glass)" : ""} | ${r.size} ${r.theme} ${launchName(r.launched)} | ${esc(r.state)}, frame ${r.frame}, t=${r.t}ms${r.scrollY ? `, y=${r.scrollY}` : ""}${crop} | ${r.ink} on ${r.bg} | ${r.pairs} states, ${r.where.size} setups |`);
    });
    L.push("");
  }

  if (overflow.length) {
    L.push("## Sideways scroll at 390");
    L.push("");
    L.push("A page scrolls sideways (document wider than the viewport), or the body's `overflow-x: hidden` hides the scroll and cuts a visible element off at the right edge instead.");
    L.push("");
    L.push("| Route | Theme | Launch | Kind | Document width | Widest element past the edge | Over by | At y |");
    L.push("|---|---|---|---|---:|---|---:|---:|");
    for (const o of overflow) L.push(`| ${o.route} | ${o.theme} | ${launchName(o.launched)} | ${o.cut ? "cut off" : "scrolls"} | ${o.scrollWidth} (viewport ${o.viewport}) | \`${esc(o.culprit?.sel)}\` ${esc(o.culprit?.text)} | ${o.culprit?.over ?? "?"} px | ${o.scrollY} |`);
    L.push("");
  }

  const reported = reports.flatMap((r) => r.reported ?? []);
  if (reported.length) {
    L.push("## Reported, not failed (the 0.2 rule)");
    L.push("");
    L.push("A miss of under 0.2 in a single frame of an animation. These do not fail the check; a second frame, a settled frame or a bigger miss does.");
    L.push("");
    L.push("| Route | Size | Theme | Launch | Element | Text | Ratio | State |");
    L.push("|---|---|---|---|---|---|---:|---|");
    const seen = new Set();
    for (const f of reported.sort((a, b) => a.ratio - b.ratio)) {
      const k = [f.route, f.size, f.theme, f.launched, f.sel, f.text].join("|");
      if (seen.has(k)) continue;
      seen.add(k);
      L.push(`| ${f.route} | ${f.size} | ${f.theme} | ${launchName(f.launched)} | \`${esc(String(f.sel).slice(0, 70))}\` | ${esc(String(f.text).slice(0, 30))} | ${r2(f.ratio)} / ${f.required} | ${esc(f.state)} |`);
    }
    L.push("");
  }

  // #31: items that failed one pair of shots and passed the next, each with its readings.
  const unc = jobs.flatMap((j) => (j.unconfirmed || []).map((u) => ({ ...u, job: j.id })));
  if (unc.length) {
    L.push("## Unconfirmed (failed one pair of shots, then passed or could not be read in the next)");
    L.push("");
    L.push("A job fails when one element is unconfirmed on two frames or more, or has more than 3.");
    L.push("");
    for (const u of unc) L.push(`- ${esc(u.job)}: ${esc(u.sel.slice(-60))} "${esc(u.text)}", ${esc(u.state)}, frame ${u.frame}: ${u.first.ratio} (${u.first.ink} on ${u.first.bg}), then ${u.second.unread ? esc(u.second.unread) : `${u.second.ratio} (${u.second.ink} on ${u.second.bg})`}${u.stable === false ? " (first pair unstable)" : ""}, needs ${u.required}`);
    L.push("");
  }
  const errs = jobs.filter((j) => j.error);
  const notes = jobs.filter((j) => j.notes?.length || j.unstableFrames);
  if (errs.length || notes.length) {
    L.push("## Job notes");
    L.push("");
    for (const j of errs) L.push(`- ERROR ${j.id}: ${esc(j.error.split("\n")[0])}`);
    for (const j of notes) L.push(`- ${j.id}: ${[...(j.notes || []), j.unstableFrames ? `${j.unstableFrames} frames changed between the two shots (measured anyway)` : null].filter(Boolean).map(esc).join("; ")}`);
    L.push("");
  }
  return L.join("\n");
}

// ---- CLI: merge shard reports --------------------------------------------------------
function findReports(p, out = []) {
  if (!existsSync(p)) return out;
  if (statSync(p).isFile()) return p.endsWith(".json") ? [...out, p] : out;
  for (const n of readdirSync(p)) {
    const q = join(p, n);
    if (statSync(q).isDirectory()) findReports(q, out);
    else if (n === "report.json") out.push(q);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
  const paths = args.filter((a) => !a.startsWith("--"));
  const files = paths.flatMap((p) => findReports(resolve(p)));
  if (!files.length) {
    console.error("contrast summary: no report.json found");
    process.exit(2);
  }
  const reports = files.map((f) => ({ ...JSON.parse(readFileSync(f, "utf8")), dir: dirname(f) }));
  // Crop paths are relative to each shard's folder: copy them next to the merged report.
  const out = opt("out") ? resolve(opt("out")) : null;
  if (out) {
    mkdirSync(join(out, "crops"), { recursive: true });
    for (const r of reports)
      for (const f of r.failures)
        if (f.crop && existsSync(join(r.dir, f.crop)) && resolve(r.dir) !== out) copyFileSync(join(r.dir, f.crop), join(out, f.crop));
  }
  const md = renderSummary(reports, { top: Number(opt("top")) || 50 });
  if (out) {
    writeFileSync(join(out, "summary.md"), md);
    writeFileSync(join(out, "report.json"), JSON.stringify({ meta: { merged: files.length }, jobs: reports.flatMap((r) => r.jobs), failures: reports.flatMap((r) => r.failures), reported: reports.flatMap((r) => r.reported ?? []), overflow: reports.flatMap((r) => r.overflow) }));
  }
  console.log(md);
  // KD-383 (orchestrator): judged nothing is red. No jobs, or no measurement in all of them.
  const all = reports.flatMap((r) => r.jobs);
  const judged = all.reduce((a, j) => a + (j.measured || 0), 0);
  if (!all.length || !judged) console.error(`contrast summary: ${all.length} jobs, ${judged} measurements. Nothing was judged, so this fails.`);
  const bad = !all.length || !judged || reports.some((r) => r.failures.length || r.overflow.length || r.jobs.some((j) => j.error));
  process.exit(bad && !args.includes("--no-fail") ? 1 : 0);
}
