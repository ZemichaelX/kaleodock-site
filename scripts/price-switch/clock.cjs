// The price-switch check's clock (scripts/price-switch/check.mjs): Date.now() and performance.now()
// in the Next server (the price reads the first, Next's own cache ages pages by the second), moved
// by the number of ms in the file KD_CLOCK_FILE (read again at most every 100 ms). Test only.
const fs = require("node:fs");
const file = process.env.KD_CLOCK_FILE;
const real = Date.now;
const realPerf = performance.now.bind(performance);
let offset = 0;
let readAt = 0;
const read = (t) => {
  if (t - readAt > 100) {
    readAt = t;
    try {
      offset = Number(fs.readFileSync(file, "utf8")) || 0;
    } catch {
      offset = 0;
    }
  }
};
Date.now = () => {
  const t = real();
  read(t);
  return t + offset;
};
performance.now = () => {
  read(real());
  return realPerf() + offset;
};
