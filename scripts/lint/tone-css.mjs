/**
 * CSS half of the tone lint (round 25 guard rails): outside the token file, a CSS
 * declaration that paints text or an icon (color, fill, stroke, -webkit-text-fill-color,
 * caret-color, text-decoration-color) may not use a literal colour, and the ink custom
 * properties (--ink, --text, ... see INK_VARS in eslint-plugin-kd-tone.mjs) may not be
 * defined with one. var(--token), currentColor, inherit, transparent pass; so do rgb()
 * and color-mix() built from a token (rgb(var(--ink-rgb) / 0.6)).
 *
 * export lintCss(root) -> [{ file, line, prop, value, message }]
 * CLI: node scripts/lint/tone-css.mjs  (lists, exit 1 on any)  - tone-lint.mjs runs both halves.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { TOKEN_FILES, INK_VARS } from "./eslint-plugin-kd-tone.mjs";

const INK_PROPS = new Set(["color", "fill", "stroke", "-webkit-text-fill-color", "caret-color", "text-decoration-color", "-webkit-text-stroke-color"]);
const NAMED =
  "white|black|red|green|blue|gray|grey|silver|maroon|purple|fuchsia|lime|olive|yellow|navy|teal|aqua|orange|pink|brown|gold|ivory|beige|snow|whitesmoke|ghostwhite|linen|seashell";
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const NAMED_RE = new RegExp(String.raw`(^|[\s,(])(${NAMED})($|[\s,)])`, "i");

/** A literal colour somewhere in the value: a hex, a named colour, or a colour function without a var() inside. */
export function hasLiteralColor(v) {
  if (HEX.test(v) || NAMED_RE.test(v)) return true;
  const fn = /\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(/gi;
  for (let m; (m = fn.exec(v)); ) {
    // The function's own arguments (to its closing parenthesis).
    let depth = 0;
    let i = m.index + m[0].length - 1;
    let end = i;
    for (; i < v.length; i++) {
      if (v[i] === "(") depth++;
      else if (v[i] === ")" && --depth === 0) {
        end = i;
        break;
      }
    }
    if (!/var\(/.test(v.slice(m.index, end + 1))) return true;
  }
  return false;
}

function cssFiles(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) {
      if (n === "node_modules" || n.startsWith(".")) continue;
      cssFiles(p, out);
    } else if (/\.(css|scss)$/.test(n)) out.push(p);
  }
  return out;
}

export function lintCss(root = process.cwd(), dirs = ["src"]) {
  const out = [];
  for (const file of dirs.flatMap((d) => cssFiles(join(root, d)))) {
    const r = relative(root, file).split(sep).join("/");
    if (TOKEN_FILES.includes(r)) continue;
    const src = readFileSync(file, "utf8");
    // Blank out comments, keeping line breaks so line numbers hold.
    const text = src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
    // Brace depth and line number at every offset (one pass).
    const depth = new Int16Array(text.length + 1);
    const lineAt = new Int32Array(text.length + 1);
    for (let i = 0, d = 0, l = 1; i < text.length; i++) {
      depth[i] = d;
      lineAt[i] = l;
      if (text[i] === "{") d++;
      else if (text[i] === "}") d--;
      else if (text[i] === "\n") l++;
    }
    const decl = /(^|[{;\s])(--[\w-]+|-?[a-z][\w-]*)\s*:\s*([^;{}]+?)\s*(?=;|}|$)/gm;
    for (let m; (m = decl.exec(text)); ) {
      const prop = m[2].toLowerCase();
      const value = m[3].replace(/\s*!important\s*$/, "");
      const ink = INK_PROPS.has(prop);
      const inkVar = prop.startsWith("--") && INK_VARS.test(prop);
      if (!ink && !inkVar) continue;
      const at = m.index + m[1].length;
      // Selectors like a:hover { } can look like declarations: a declaration lives inside braces.
      if (depth[at] <= 0) continue;
      if (!hasLiteralColor(value)) continue;
      const line = lineAt[at];
      out.push({
        file: r,
        line,
        prop,
        value: value.trim().slice(0, 60),
        rule: inkVar ? "css-ink-var" : "css-raw-ink",
        message: inkVar ? `Ink token ${prop} defined outside the token file` : `Raw colour as ${prop}: use a tone token`,
      });
    }
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = lintCss();
  for (const x of r) console.log(`${x.file}:${x.line}  ${x.message}  (${x.prop}: ${x.value})`);
  console.log(`${r.length} problems`);
  process.exit(r.length ? 1 : 0);
}
