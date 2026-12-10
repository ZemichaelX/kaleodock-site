/**
 * kd-tone: ESLint rules for the text-tone system (round 25 guard rails).
 *
 * The rule of the system: a surface says what it is (data-tone="light" | "dark" | ...),
 * and every text and icon colour comes from CSS custom properties defined in ONE token
 * file. Nothing else picks an ink: no raw colour as a text colour, no JS that decides
 * between a light and a dark ink. These rules catch regressions of that:
 *
 *   kd-tone/no-raw-ink   a literal colour used as text or icon ink: Tailwind classes
 *                        (text-[#...], text-[rgb(...)], text-white, text-zinc-500/70,
 *                        fill-..., stroke-..., placeholder-..., caret-..., decoration-...),
 *                        style objects (color: "#...", fill: "rgb(...)"), SVG paint
 *                        attributes (fill="#..."), and DOM writes (el.style.color = "...").
 *   kd-tone/no-js-ink    ink chosen in JS: a colour property fed from an expression
 *                        (color: ink, color: on ? a : b with a raw branch), ink custom
 *                        properties set from JS (style={{ "--ink": ... }}, setProperty("--ink")),
 *                        the old ink helpers (inkTokens(), inkFor()) called or imported
 *                        outside the token module, and light/dark conditionals that
 *                        return a literal colour.
 *
 * The token files are allowed everything. Wired in eslint.config.mjs; the CSS side is
 * scripts/lint/tone-css.mjs; both run through scripts/lint/tone-lint.mjs.
 */

// ---- config (edit here) -----------------------------------------------------------------
/** The token files: the only places that may define or choose ink. */
export const TOKEN_FILES = ["src/styles/tone.css", "src/lib/tone.ts"];
/**
 * Files the tone rules skip entirely. Globs, from the repo root. Dev-only pages, and
 * pictures whose colours are artwork, not ink: the brand marks (logos are exempt from
 * contrast rules), third-party logos and illustrated glyphs. Text in these files is not
 * checked by the lint (the browser contrast test still measures it on screen).
 */
export const IGNORED_FILES = [
  "src/app/dev/**",
  "scripts/**",
  "emails/**",
  "src/components/brand/**",
  "src/components/widgets/frame/logos.tsx",
  "src/components/widgets/WeatherGlyph.tsx",
  "src/components/sections/moreThanTaskbar/art.tsx",
];
/** Functions that pick ink in JS. Calling or importing them outside TOKEN_FILES fails. */
export const INK_FUNCTIONS = ["inkTokens", "inkFor", "pickInk", "inkOn", "textOn", "toneInk"];
/** Modules whose exports are ink pickers. Importing them outside TOKEN_FILES fails. */
export const INK_MODULES = ["@/lib/inkTokens", "./inkTokens", "../lib/inkTokens"];
/** Custom properties that carry ink. Setting them from JS (outside TOKEN_FILES) fails. */
export const INK_VARS = /^--(ink|text|fg|on-|accent-ink|accent-text|kd-accent-on|wpk-ink|tone-ink)/;
// -------------------------------------------------------------------------------------------

const COLOR_WORDS =
  "white|black|red|green|blue|gray|grey|silver|maroon|purple|fuchsia|lime|olive|yellow|navy|teal|aqua|orange|pink|brown|gold|ivory|beige|snow|whitesmoke|ghostwhite|linen|seashell";
const TW_PALETTE = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
/** A Tailwind class that paints text or an icon with a colour that is not a token. */
const RAW_TW = new RegExp(
  String.raw`(?:^|[\s"'\x60:!])((?:[\w-]+:)*!?(?:text|fill|stroke|placeholder|caret|decoration)-(?:\[(?!(?:color:)?var\()(?:color:)?(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix|color)\()[^\]]*\]|(?:white|black)|(?:${TW_PALETTE})-\d{2,3})(?:\/[\w.[\]%]+)?)(?=$|[\s"'\x60])`,
  "g",
);
const RAW_COLOR = new RegExp(String.raw`#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\((?![^)]*var\()|^\s*(?:${COLOR_WORDS})\s*$`, "i");
// A token (a var() whose fallback, if any, is another token), a keyword, or a paint server (url(#gradient)).
const SAFE_VALUE = /^\s*(?:var\(--[\w-]+(?:\s*,\s*var\(--[\w-]+\))?\s*\)|currentcolor|inherit|transparent|unset|initial|revert|none|url\(.*\))\s*$/i;
const INK_PROPS = new Set(["color", "fill", "stroke", "WebkitTextFillColor", "-webkit-text-fill-color", "caretColor", "caret-color", "textDecorationColor", "text-decoration-color", "webkitTextFillColor"]);

const rel = (ctx) => {
  const f = (ctx.filename || ctx.getFilename()).replace(/\\/g, "/");
  const root = (ctx.cwd || process.cwd()).replace(/\\/g, "/");
  return f.startsWith(root + "/") ? f.slice(root.length + 1) : f;
};
const globToRe = (g) => new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\0").replace(/\*/g, "[^/]*").replace(/\0/g, ".*") + "$");
const IGNORED = IGNORED_FILES.map(globToRe);
const exempt = (ctx) => {
  const r = rel(ctx);
  return TOKEN_FILES.includes(r) || IGNORED.some((re) => re.test(r));
};
const keyName = (p) => (p.key ? (p.key.type === "Identifier" ? p.key.name : p.key.type === "Literal" ? String(p.key.value) : null) : null);
const strOf = (n) => (n.type === "Literal" && typeof n.value === "string" ? n.value : n.type === "TemplateLiteral" && n.expressions.length === 0 ? n.quasis[0].value.cooked : null);

/** Classify a colour value: "ok", "raw" (a literal colour) or "js" (picked by an expression). */
function classify(n) {
  if (!n) return "ok";
  if (n.type === "TSAsExpression" || n.type === "TSSatisfiesExpression" || n.type === "TSNonNullExpression") return classify(n.expression);
  const s = strOf(n);
  if (s !== null) return SAFE_VALUE.test(s) ? "ok" : RAW_COLOR.test(s) ? "raw" : "ok";
  if (n.type === "Literal") return "ok";
  if (n.type === "TemplateLiteral") {
    if (n.quasis.some((q) => RAW_COLOR.test(q.value.cooked || ""))) return "raw";
    // url(#${id}-grad): a gradient paint server, not an ink.
    return /^\s*url\(/.test(n.quasis[0].value.cooked || "") ? "ok" : "js";
  }
  if (n.type === "ConditionalExpression") {
    const a = classify(n.consequent);
    const b = classify(n.alternate);
    return a === "raw" || b === "raw" ? "raw" : a === "js" || b === "js" ? "js" : "ok";
  }
  if (n.type === "LogicalExpression") {
    const b = classify(n.right);
    const a = classify(n.left);
    return a === "raw" || b === "raw" ? "raw" : "js";
  }
  if (n.type === "Identifier" && n.name === "undefined") return "ok";
  return "js";
}

/** Is this object literal a style object (a JSX style prop, or named like one)? */
function isStyleObject(obj) {
  const p = obj.parent;
  if (!p) return false;
  if (p.type === "JSXExpressionContainer" && p.parent?.type === "JSXAttribute") return /^style$/i.test(p.parent.name?.name);
  if (p.type === "VariableDeclarator" && p.id.type === "Identifier") return /style|css$/i.test(p.id.name);
  if (p.type === "Property" && obj === p.value) return /style$/i.test(keyName(p) || "");
  if (p.type === "TSAsExpression" || p.type === "TSSatisfiesExpression") return isStyleObject(p);
  if (p.type === "ReturnStatement" || p.type === "ArrowFunctionExpression") {
    let f = p;
    while (f && !/Function/.test(f.type)) f = f.parent;
    const name = f?.id?.name || (f?.parent?.type === "VariableDeclarator" ? f.parent.id.name : "");
    return /style/i.test(name || "");
  }
  return false;
}

const noRawInk = {
  meta: {
    type: "problem",
    docs: { description: "Text and icon ink comes from the tone tokens, never a literal colour." },
    schema: [],
    messages: {
      tw: "Raw text colour class '{{cls}}': use a tone token (data-tone on the surface, text-[var(--ink...)]) instead.",
      style: "Raw colour as {{prop}} ({{value}}): ink comes from the tone tokens.",
      attr: "Raw colour in the SVG {{prop}} attribute ({{value}}): use currentColor or a tone token.",
      dom: "Raw colour written to style.{{prop}} from JS: ink comes from the tone tokens.",
    },
  },
  create(ctx) {
    if (exempt(ctx)) return {};
    const checkString = (node, s) => {
      if (!s || !/(text|fill|stroke|placeholder|caret|decoration)-/.test(s)) return;
      RAW_TW.lastIndex = 0;
      for (let m; (m = RAW_TW.exec(s)); ) ctx.report({ node, messageId: "tw", data: { cls: m[1] } });
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") checkString(node, node.value);
      },
      TemplateElement(node) {
        checkString(node, node.value.cooked);
      },
      Property(node) {
        const k = keyName(node);
        if (!k || !INK_PROPS.has(k) || node.parent.type !== "ObjectExpression" || !isStyleObject(node.parent)) return;
        if (classify(node.value) === "raw") ctx.report({ node, messageId: "style", data: { prop: k, value: ctx.sourceCode.getText(node.value).slice(0, 40) } });
      },
      JSXAttribute(node) {
        const n = node.name?.name;
        // Gradient stops are artwork; the shape that uses the gradient is what paints.
        if (!["fill", "stroke", "color"].includes(n) || !node.value) return;
        const v = node.value.type === "JSXExpressionContainer" ? node.value.expression : node.value;
        if (classify(v) === "raw") ctx.report({ node, messageId: "attr", data: { prop: n, value: ctx.sourceCode.getText(v).slice(0, 40) } });
      },
      AssignmentExpression(node) {
        const l = node.left;
        if (l.type !== "MemberExpression" || l.object.type !== "MemberExpression") return;
        const prop = l.property.name;
        if (l.object.property?.name === "style" && INK_PROPS.has(prop) && classify(node.right) === "raw") ctx.report({ node, messageId: "dom", data: { prop } });
      },
    };
  },
};

const noJsInk = {
  meta: {
    type: "problem",
    docs: { description: "JS never chooses ink: the surface's data-tone and the token file do." },
    schema: [],
    messages: {
      style: "Ink chosen in JS ({{prop}}: {{value}}): set data-tone on the surface and let the token file pick the ink.",
      attr: "Icon ink chosen in JS ({{prop}}={{value}}): use currentColor and data-tone.",
      call: "{{name}}() picks ink in JS: outside the token module, set data-tone instead.",
      import: "Importing the ink picker '{{name}}' outside the token module: set data-tone instead.",
      var: "Ink custom property {{name}} set from JS: ink tokens are defined in the token file only.",
      cond: "A light/dark condition that returns a literal colour: ink is chosen by data-tone and the token file.",
      dom: "Ink written to style.{{prop}} from JS: set data-tone instead.",
    },
  },
  create(ctx) {
    if (exempt(ctx)) return {};
    const toneTest = (t) => {
      const src = ctx.sourceCode.getText(t);
      return /["'`](light|dark)["'`]|\b\w*(ink|tone|dark|light)\w*\b/i.test(src);
    };
    return {
      Property(node) {
        const k = keyName(node);
        if (!k || node.parent.type !== "ObjectExpression") return;
        if (INK_VARS.test(k)) return void ctx.report({ node, messageId: "var", data: { name: k } });
        if (INK_PROPS.has(k) && isStyleObject(node.parent) && classify(node.value) === "js")
          ctx.report({ node, messageId: "style", data: { prop: k, value: ctx.sourceCode.getText(node.value).slice(0, 40) } });
      },
      JSXAttribute(node) {
        const n = node.name?.name;
        if (!["fill", "stroke", "color"].includes(n) || node.value?.type !== "JSXExpressionContainer") return;
        if (classify(node.value.expression) === "js") ctx.report({ node, messageId: "attr", data: { prop: n, value: ctx.sourceCode.getText(node.value.expression).slice(0, 40) } });
      },
      CallExpression(node) {
        const c = node.callee;
        const name = c.type === "Identifier" ? c.name : c.type === "MemberExpression" && !c.computed ? c.property.name : null;
        if (name && INK_FUNCTIONS.includes(name)) return void ctx.report({ node, messageId: "call", data: { name } });
        // el.style.setProperty("--ink", ...) / setProperty("color", ...)
        if (name === "setProperty" && node.arguments[0]) {
          const p = strOf(node.arguments[0]);
          if (p && (INK_VARS.test(p) || INK_PROPS.has(p))) ctx.report({ node, messageId: "var", data: { name: p } });
        }
      },
      ImportDeclaration(node) {
        const src = String(node.source.value);
        if (INK_MODULES.includes(src)) return void ctx.report({ node, messageId: "import", data: { name: src } });
        for (const s of node.specifiers) if (s.type === "ImportSpecifier" && INK_FUNCTIONS.includes(s.imported.name)) ctx.report({ node: s, messageId: "import", data: { name: s.imported.name } });
      },
      ConditionalExpression(node) {
        if ((classify(node.consequent) === "raw" || classify(node.alternate) === "raw") && toneTest(node.test)) ctx.report({ node, messageId: "cond" });
      },
      AssignmentExpression(node) {
        const l = node.left;
        if (l.type !== "MemberExpression" || l.object.type !== "MemberExpression") return;
        const prop = l.property.name;
        if (l.object.property?.name === "style" && INK_PROPS.has(prop) && classify(node.right) === "js") ctx.report({ node, messageId: "dom", data: { prop } });
      },
    };
  },
};

const plugin = {
  meta: { name: "kd-tone", version: "1.0.0" },
  rules: { "no-raw-ink": noRawInk, "no-js-ink": noJsInk },
};
export default plugin;
