#!/usr/bin/env node
/**
 * KD-209 (round 1Z): LAUNCH_AT as the launch guard reads it (src/lib/pricing.ts, launchAtProblem).
 * Only ISO 8601 with a time and its zone, and no more than 60 days after the build: a wrong year
 * kept $6.99 for a year, and "12.01.2027 15:00Z" counted as 1 December. KD-268 (round 2E): and not
 * before 25 December 2026 (last year's date showed the regular price from the first second).
 *   node scripts/price-switch/launch-at.mjs                              the cases
 *   node scripts/price-switch/launch-at.mjs 2027-01-12T18:00:00+03:00    one value, said in UTC and Nairobi time
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const jiti = createJiti(import.meta.url, { alias: { "@": path.join(root, "src") } });
const { launchAtProblem, launchAtMs, launchAtInWords } = await jiti.import(path.join(root, "src/lib/pricing.ts"));

const one = process.argv[2];
if (one !== undefined) {
  const p = launchAtProblem(one);
  console.log(p ? `Refused: ${p}.` : `Accepted: ${launchAtInWords(launchAtMs(one))}.`);
  process.exit(p ? 1 : 0);
}

const now = Date.parse("2026-12-24T12:00:00Z");
// KD-268: a build long after launch (rebuilds, a redeploy in March) still takes the launch moment.
const later = Date.parse("2027-03-30T12:00:00Z");
const cases = [
  ["2027-01-12T15:00:00Z", true],
  ["2027-01-12T16:00:00+01:00", true],
  ["2027-01-12T15:00Z", true],
  ["2027-01-12T18:00:00+03:00", true], // 18:00 in Nairobi
  ["2026-12-25T00:00:00Z", true], // the earliest
  ["2026-12-24T23:59:59Z", false], // KD-268: just before it
  ["2026-01-12T15:00:00Z", false], // KD-268: last year's number
  ["2026-12-12T15:00:00Z", false], // KD-268: the wrong month
  ["2027-02-22T12:00:00Z", true], // 60 days ahead
  ["2027-02-23T12:00:01Z", false], // just over 60 days
  ["2028-01-12T15:00:00Z", false], // the wrong year
  ["12.01.2027 15:00Z", false],
  ["2027-01-12T15:00:00", false], // no zone
  ["2027-01-12", false], // no time
  ["2027-02-30T15:00:00Z", false],
  ["2027-13-01T15:00:00Z", false],
  ["", false],
];
cases.push(["2027-01-12T15:00:00Z", true, later]);
let fails = 0;
for (const [v, ok, at = now] of cases) {
  const p = launchAtProblem(v, at);
  const good = ok ? p === null : p !== null;
  if (!good) fails++;
  console.log(`  ${good ? "ok  " : "FAIL"}  ${JSON.stringify(v)}${at === now ? "" : " (built 30 March 2027)"}: ${p ?? `accepted, ${launchAtInWords(launchAtMs(v))}`}`);
}
console.log(fails ? `\n${fails} failed.` : "\nAll passed.");
process.exit(fails ? 1 : 0);
