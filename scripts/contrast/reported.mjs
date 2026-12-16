#!/usr/bin/env node
/**
 * The 0.2 rule's paper trail (owner, round 33).
 *
 *   node scripts/contrast/reported.mjs <merged report dir> <previous runs dir>
 *
 * A miss of under 0.2 in a single mid-animation frame is reported, not failed (run.mjs). So that
 * these never go quiet, every run lists them, with the frame, ratio and element, in the run's
 * summary and in a PR comment (this script prints the markdown for both). An element reported in
 * three runs in a row fails: this run and the two before it that produced a list.
 *
 * Reads <report dir>/report.json (summary.mjs's merged report) and writes
 * <report dir>/reported.json, this run's list, which CI keeps as the "contrast-reported"
 * artifact. <previous runs dir> holds earlier runs' reported.json files, one folder each, newest
 * first in order.txt (CI downloads them; a run with no list, cancelled or failed before the
 * report, is skipped, never counted as clean). Exits 1 when an element reaches 3 in a row.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { norm } from "./summary.mjs";

const [dir = "contrast-report", prevDir = "prev"] = process.argv.slice(2);
const RUN = process.env.GITHUB_RUN_NUMBER ? `run ${process.env.GITHUB_RUN_NUMBER}` : "this run";
const SHA = (process.env.PR_HEAD_SHA || process.env.GITHUB_SHA || "").slice(0, 7);
const URL = process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : "";
const STREAK = 3;

/** One element: same page, same element and text, whatever the size, theme or frame. */
const keyOf = (f) => [f.route, norm(f.sel), norm(f.text)].join("|");
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

const reportPath = join(dir, "report.json");
if (!existsSync(reportPath)) {
  console.log("<!-- contrast-reported -->\n## Contrast: reported, not failed\n\nNo merged contrast report in this run, so no list.");
  process.exit(0);
}
const report = JSON.parse(readFileSync(reportPath, "utf8"));
const items = report.reported ?? [];

// This run: one entry per element, its worst measurement, and every place it showed.
const now = new Map();
for (const f of items) {
  const k = keyOf(f);
  const e = now.get(k);
  const where = `${f.size} ${f.theme} ${f.launched ? "launched" : "pre-launch"}`;
  if (!e) now.set(k, { key: k, worst: f, where: new Set([where]) });
  else {
    e.where.add(where);
    if (f.ratio < e.worst.ratio) e.worst = f;
  }
}
writeFileSync(join(dir, "reported.json"), JSON.stringify({ run: RUN, sha: SHA, keys: [...now.keys()], items }));

// Earlier runs, newest first.
const order = existsSync(join(prevDir, "order.txt")) ? readFileSync(join(prevDir, "order.txt"), "utf8").split(/\s+/).filter(Boolean) : [];
const prev = order
  .map((id) => join(prevDir, id, "reported.json"))
  .filter((p) => existsSync(p))
  .map((p) => new Set(JSON.parse(readFileSync(p, "utf8")).keys ?? []));

const streakOf = (k) => {
  let n = 1;
  for (const s of prev) {
    if (!s.has(k)) break;
    n++;
  }
  return n;
};

const L = [];
L.push("<!-- contrast-reported -->");
L.push("## Contrast: reported, not failed (the 0.2 rule)");
L.push("");
L.push(`${RUN}${SHA ? `, commit ${SHA}` : ""}${URL ? `, [log](${URL})` : ""}. A miss of under 0.2 in a single frame of an animation is listed here instead of failing. The same element in ${STREAK} runs in a row fails the check. Earlier runs with a list: ${prev.length} found.`);
L.push("");
let failing = 0;
if (!now.size) L.push("None in this run.");
else {
  L.push("| Runs in a row | Page | Element | Text | Ratio | Frame | Where |");
  L.push("|---:|---|---|---|---:|---|---|");
  for (const e of [...now.values()].sort((a, b) => a.worst.ratio - b.worst.ratio)) {
    const n = streakOf(e.key);
    if (n >= STREAK) failing++;
    const f = e.worst;
    L.push(`| ${n >= STREAK ? `**${n}, fails**` : n} | ${f.route} | \`${esc(String(f.sel).slice(0, 80))}\` | ${esc(String(f.text).slice(0, 40))} | ${f.ratio.toFixed(2)} of ${f.required} | ${esc(f.state)}, frame ${f.frame} | ${[...e.where].join("; ")} |`);
  }
}
L.push("");
if (failing) L.push(`**${failing} element${failing > 1 ? "s" : ""} reported ${STREAK} runs in a row: the check fails until ${failing > 1 ? "they are" : "it is"} fixed.**`);
console.log(L.join("\n"));
process.exit(failing ? 1 : 0);
