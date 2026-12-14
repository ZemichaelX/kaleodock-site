// Round 25 (tone): before vs after, from two tone-probe.js sample files.
// node docs/review/round-25/tone/scripts/compare.js <before.json[,more.json]> <after.json[,more.json]>
// Per case and element: the worst sample (5th percentile ratio of its glyph pixels) and how many
// samples fall under the threshold (4.5:1 text, 3:1 display text and icons).
const fs = require("fs");
const load = (arg) => arg.split(",").flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")));
const [before, after] = [load(process.argv[2]), load(process.argv[3])];
const key = (r) => `${r.case}|${r.name}`;
const keys = [...new Set([...before, ...after].map(key))];
const stat = (rs) => {
  if (!rs.length) return null;
  const w = rs.reduce((a, r) => (r.p5 < a.p5 ? r : a));
  return { worst: w.p5, where: w.where, fails: rs.filter((r) => !r.ok).length, n: rs.length };
};
const pad = (s, n) => String(s).padEnd(n);
console.log(`${pad("case / element", 30)} ${pad("before worst (fails/samples)", 32)} after worst (fails/samples)`);
let lastCase = "";
for (const k of keys) {
  const [c, name] = k.split("|");
  if (c !== lastCase) console.log(`-- ${(lastCase = c)}`);
  const b = stat(before.filter((r) => key(r) === k));
  const a = stat(after.filter((r) => key(r) === k));
  const f = (s) => (s ? `${s.worst.toFixed(2)}:1 (${s.fails}/${s.n})` : "n/a");
  console.log(`${pad("   " + name, 30)} ${pad(f(b), 32)} ${f(a)}${a && a.fails ? `   worst at ${a.where}` : ""}`);
}
