#!/usr/bin/env node
/**
 * KD-209 (round 1Z): LAUNCH_AT as the launch guard reads it (src/lib/pricing.ts, launchAtProblem).
 * Only ISO 8601 with a time and its zone, and no more than 60 days after the build: a wrong year
 * kept $6.99 for a year, and "12.01.2027 15:00Z" counted as 1 December.
 *   node scripts/price-switch/launch-at.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const jiti = createJiti(import.meta.url, { alias: { "@": path.join(root, "src") } });
const { launchAtProblem } = await jiti.import(path.join(root, "src/lib/pricing.ts"));

const now = Date.parse("2026-12-24T12:00:00Z");
const cases = [
  ["2027-01-12T15:00:00Z", true],
  ["2027-01-12T16:00:00+01:00", true],
  ["2027-01-12T15:00Z", true],
  ["2026-11-01T15:00:00Z", true], // a build after launch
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
let fails = 0;
for (const [v, ok] of cases) {
  const p = launchAtProblem(v, now);
  const good = ok ? p === null : p !== null;
  if (!good) fails++;
  console.log(`  ${good ? "ok  " : "FAIL"}  ${JSON.stringify(v)}: ${p ?? "accepted"}`);
}
console.log(fails ? `\n${fails} failed.` : "\nAll passed.");
process.exit(fails ? 1 : 0);
