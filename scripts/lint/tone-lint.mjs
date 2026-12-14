#!/usr/bin/env node
/**
 * Tone lint (round 25 guard rails): raw text colours and ink chosen in JS, outside the
 * token files (TOKEN_FILES in eslint-plugin-kd-tone.mjs).
 *
 *   node scripts/lint/tone-lint.mjs            every problem, file:line; exit 1 on any (blocking)
 *   node scripts/lint/tone-lint.mjs --report   counts by file and rule; always exit 0
 *   node scripts/lint/tone-lint.mjs --json=out.json   also write the problems as JSON
 *
 * Two halves: the kd-tone ESLint rules over src/**\/*.{ts,tsx} (eslint.config.mjs turns
 * them on when KD_TONE_LINT is set; this script sets it to "error") and the CSS check
 * (tone-css.mjs) over src/**\/*.css.
 *
 * CI (.github/workflows/site-checks.yml) runs --report until the tone rebuild lands. To
 * make it blocking, set the repository variable TONE_LINT_BLOCKING to 1 (Settings,
 * Secrets and variables, Actions, Variables); the workflow then runs it without --report.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { lintCss } from "./tone-css.mjs";

process.env.KD_TONE_LINT = "error";
const args = process.argv.slice(2);
const report = args.includes("--report");
const json = args.find((a) => a.startsWith("--json="))?.slice(7);
const root = process.cwd();

const { ESLint } = await import("eslint");
const eslint = new ESLint({ cwd: root, ruleFilter: ({ ruleId }) => ruleId.startsWith("kd-tone/") });
const results = await eslint.lintFiles(["src/**/*.ts", "src/**/*.tsx"]);
const problems = [];
for (const r of results)
  for (const m of r.messages) {
    if (!m.ruleId) {
      if (m.fatal) problems.push({ file: r.filePath.slice(root.length + 1), line: m.line, rule: "parse", message: m.message });
      continue;
    }
    problems.push({ file: r.filePath.slice(root.length + 1), line: m.line, rule: m.ruleId, message: m.message });
  }
for (const c of lintCss(root)) problems.push({ file: c.file, line: c.line, rule: `kd-tone/${c.rule}`, message: `${c.message} (${c.prop}: ${c.value})` });

if (json) writeFileSync(resolve(root, json), JSON.stringify(problems, null, 1));

if (report) {
  const byFile = new Map();
  const byRule = new Map();
  for (const p of problems) {
    byFile.set(p.file, (byFile.get(p.file) || 0) + 1);
    byRule.set(p.rule, (byRule.get(p.rule) || 0) + 1);
  }
  console.log(`Tone lint report: ${problems.length} problems in ${byFile.size} files\n`);
  console.log("By rule:");
  for (const [r, n] of [...byRule].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(5)}  ${r}`);
  console.log("\nBy file:");
  for (const [f, n] of [...byFile].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) console.log(`  ${String(n).padStart(5)}  ${f}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = [`### Tone lint (report mode, not blocking)`, ``, `${problems.length} problems in ${byFile.size} files.`, ``, `| Problems | File |`, `|---:|---|`, ...[...byFile].sort((a, b) => b[1] - a[1]).map(([f, n]) => `| ${n} | ${f} |`), ``].join("\n");
    const { appendFileSync } = await import("node:fs");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
  }
  process.exit(0);
}
for (const p of problems) console.log(`${p.file}:${p.line}  ${p.message}  [${p.rule}]`);
console.log(`\n${problems.length} tone problems`);
process.exit(problems.length ? 1 : 0);
