import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import kdTone from "./scripts/lint/eslint-plugin-kd-tone.mjs";

/*
 * Round 25 guard rails: the kd-tone rules (scripts/lint/eslint-plugin-kd-tone.mjs) flag raw
 * text colours and ink chosen in JS outside the token files. Until the tone rebuild lands
 * they are off in a plain `eslint` run and on in `node scripts/lint/tone-lint.mjs`, which
 * sets KD_TONE_LINT=error. To enforce them in every lint run, change the default below
 * from "off" to "error".
 */
const TONE_LINT = process.env.KD_TONE_LINT || "off";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "kd-tone": kdTone },
    rules: {
      "kd-tone/no-raw-ink": TONE_LINT,
      "kd-tone/no-js-ink": TONE_LINT,
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
