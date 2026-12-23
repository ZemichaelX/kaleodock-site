// The source stamp of the site's stylesheet (scripts/build/check-css.mjs has the why).
//
// next.config.ts calls writeCssStamp() before every build and dev server: it writes
// src/app/css-stamp.css (git-ignored), which globals.css imports, so the built CSS carries
// `--kd-css-stamp: "<hash>"`, the first 16 hex of the SHA-256 of src/app/globals.css.
// check-css.mjs computes the same hash and fails the build if the CSS carries another.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export function cssStamp(root = process.cwd()) {
  const src = fs.readFileSync(path.join(root, "src/app/globals.css"));
  return crypto.createHash("sha256").update(src).digest("hex").slice(0, 16);
}

export function writeCssStamp(root = process.cwd()) {
  const file = path.join(root, "src/app/css-stamp.css");
  const body =
    "/* Written by next.config.ts before every build (scripts/build/css-stamp.mjs): the hash of\n" +
    "   globals.css, checked in the built CSS by scripts/build/check-css.mjs. Not in git. */\n" +
    `:root { --kd-css-stamp: "${cssStamp(root)}"; }\n`;
  let old = null;
  try {
    old = fs.readFileSync(file, "utf8");
  } catch {}
  if (old === body) return;
  // Written whole and renamed into place: next.config runs in more than one process.
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, body);
  fs.renameSync(tmp, file);
}
