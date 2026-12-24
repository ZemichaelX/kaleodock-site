#!/usr/bin/env node
/**
 * License API contract test (docs/decisions.md, "License API contract"). No database, no network.
 *
 * docs/license-test-vector.json is shared with the app repo, which copies it unchanged. It holds a
 * TEST-ONLY signing key (derived from a public seed, never used for real tokens), its public key,
 * a device ID, a license ID, a fixed time, the token the site must produce for them, and that
 * token's claims. This test loads the site's own src/lib/server/license.ts with that key and checks:
 *   - activationToken() produces exactly the vector's token, byte for byte;
 *   - the signature is Ed25519 over the base64url payload text and verifies with the vector's
 *     public key, which is what publicKeyB64url() (GET /api/license/public-key) returns;
 *   - dev is sha256("device:" + deviceId), lowercase hex; iat and exp are seconds, exp = iat + 30 days;
 *   - sandbox tokens carry "env":"sandbox";
 *   - the error codes and statuses in licenseApi.ts are the contract's, every one documented.
 *   node scripts/license/contract-test.mjs           check
 *   node scripts/license/contract-test.mjs --write   regenerate the vector (only when the contract changes)
 */
import { createHash, createPublicKey, verify } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const VECTOR = path.join(root, "docs/license-test-vector.json");
const write = process.argv.includes("--write");
const fails = [];
const check = (ok, what) => (ok ? console.log(`  ok    ${what}`) : (fails.push(what), console.log(`  FAIL  ${what}`)));

// The test key: an Ed25519 seed derived from a public string, so anyone can rebuild it.
const SEED_TEXT = "kaleodock-site license test vector v1";
const seed = createHash("sha256").update(SEED_TEXT).digest();
const pkcs8 = Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]);
process.env.LICENSE_SIGNING_KEY = pkcs8.toString("base64");
delete process.env.NEXT_PUBLIC_KD_DEPLOY_ENV; // not production: the vector is a sandbox token

const jiti = createJiti(import.meta.url, { alias: { "server-only": path.join(root, "scripts/license/server-only-stub.cjs"), "@": path.join(root, "src") }, interopDefault: true });
const lic = await jiti.import(path.join(root, "src/lib/server/license.ts"));

const input = { deviceId: "test-device-0001", licenseId: "00000000-0000-4000-8000-000000000001", now: "2026-12-22T00:00:00.000Z" };
const dev = lic.deviceHash(input.deviceId);
const made = lic.activationToken(input.licenseId, dev, new Date(input.now));

if (write) {
  const [body] = made.token.split(".");
  const vector = {
    note: "TEST ONLY. This signing key is derived from a public seed and never signs real tokens. Shared by kaleodock-site and the app; contract in kaleodock-site docs/decisions.md, 'License API contract'.",
    seed: SEED_TEXT,
    signingKeyPkcs8Base64: pkcs8.toString("base64"),
    signingKeySeedHex: seed.toString("hex"),
    publicKeyBase64url: lic.publicKeyB64url(),
    input,
    dev,
    token: made.token,
    expiresAt: made.expiresAt,
    claims: JSON.parse(Buffer.from(body, "base64url").toString("utf8")),
  };
  writeFileSync(VECTOR, JSON.stringify(vector, null, 2) + "\n");
  console.log(`wrote ${path.relative(root, VECTOR)}`);
}

const v = JSON.parse(readFileSync(VECTOR, "utf8"));
console.log("License contract");
check(made.token === v.token, "the site's code produces exactly the vector's token");
check(made.expiresAt === v.expiresAt, "expiresAt matches");
check(lic.publicKeyB64url() === v.publicKeyBase64url, "publicKeyB64url() (the /api/license/public-key value) is the vector's public key");

const raw = Buffer.from(v.publicKeyBase64url, "base64url");
check(raw.length === 32 && !/[+/=]/.test(v.publicKeyBase64url), "public key: 32 raw bytes, base64url without padding");
const pub = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), raw]), format: "der", type: "spki" });
const [body, sig] = v.token.split(".");
check(v.token.split(".").length === 2 && !/[+/=]/.test(v.token), "token: two base64url parts without padding");
check(verify(null, Buffer.from(body, "ascii"), pub, Buffer.from(sig, "base64url")), "signature is Ed25519 over the base64url payload text");
check(!verify(null, Buffer.from(body, "base64url"), pub, Buffer.from(sig, "base64url")), "and not over the decoded JSON");

const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
check(JSON.stringify(claims) === JSON.stringify(v.claims), "claims match the vector");
check(JSON.stringify(Object.keys(claims)) === JSON.stringify(["v", "lic", "dev", "env", "max", "iat", "exp"]), "claims are v, lic, dev, env, max, iat, exp");
check(claims.dev === createHash("sha256").update(`device:${input.deviceId}`).digest("hex") && /^[0-9a-f]{64}$/.test(claims.dev), 'dev is sha256("device:" + deviceId), lowercase hex');
check(claims.iat === Date.parse(input.now) / 1000 && claims.exp - claims.iat === 30 * 86_400, "iat and exp are Unix seconds, exp = iat + 30 days");
check(claims.env === "sandbox" && claims.v === 1 && claims.max === 3 && claims.lic === input.licenseId, 'outside production: "env":"sandbox", v 1, max 3');

const api = readFileSync(path.join(root, "src/lib/server/licenseApi.ts"), "utf8");
const status = Object.fromEntries([...api.match(/const STATUS[^=]*=\s*\{([^}]*)\}/)[1].matchAll(/(\w+):\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]));
const CONTRACT = { invalid_request: 400, invalid_key: 404, revoked: 403, device_limit: 409, not_activated: 404, rate_limited: 429, unavailable: 503 };
check(JSON.stringify(status) === JSON.stringify(CONTRACT), `error codes and statuses are the contract's (${Object.keys(status).join(", ")})`);
const store = readFileSync(path.join(root, "src/lib/server/licenseStore.ts"), "utf8");
const sent = new Set([...store.matchAll(/error: "(\w+)"/g), ...api.matchAll(/error: (?:key \? )?"(\w+)"/g), ...api.matchAll(/: "(\w+)" \}\)/g)].map((m) => m[1]));
const unknown = [...sent].filter((c) => !(c in CONTRACT));
check(unknown.length === 0, `no error code outside the contract${unknown.length ? `: ${unknown.join(", ")}` : ""}`);
check([...store.matchAll(/return \{ ok: true[^\n]*/g)].every((m) => m[0].includes("devices: {")), "every success body carries devices { used, max }");
// KD-137/138: the revoked answer carries reason "refund" for a refund, and nothing more for a chargeback.
const revokedFn = store.slice(store.indexOf("function revokedAnswer"), store.indexOf("\n}\n", store.indexOf("function revokedAnswer")));
check(/reason === "refund" \? \{ ok: false, error: "revoked", reason: "refund" \} : \{ ok: false, error: "revoked" \}/.test(revokedFn), 'revoked: {"error":"revoked","reason":"refund"} for a refund, {"error":"revoked"} for a chargeback');
check((store.match(/return revokedAnswer\(lic\.revoked_reason\)/g) || []).length === 2 && !/if \(lic\.revoked_at\) return \{ ok: false, error: "revoked" \}/.test(store), "activate and validate both answer through revokedAnswer");
// The support mark (for the app's self-reactivation): validate says reason "support" only after a release by support.
check(/released_by = \$3/.test(store) && /by === "support" \? "support" : null/.test(store) && /deactivate\(key: string, device: string, by: "app" \| "support" = "app"\)/.test(store), 'deactivate writes released_by "support" only for support, nothing for the app');
check(/bySupport \? \{ reason: "support" as const \} : \{\}/.test(store), 'validate: {"error":"not_activated","reason":"support"} after a support release, nothing more otherwise');
const support = readFileSync(path.join(root, "src/lib/server/licenseSupport.ts"), "utf8");
check(/pc\.deviceHash, "support"\)/.test(support), "the support script releases with by = support");
const decisions = readFileSync(path.join(root, "docs/decisions.md"), "utf8");
const section = decisions.slice(decisions.indexOf("## License API contract"));
check(decisions.includes("## License API contract") && Object.keys(CONTRACT).every((c) => section.includes(`\`${c}\``)), "docs/decisions.md documents every code");
check(section.includes('"reason": "refund"'), "docs/decisions.md documents the refund reason");
check(section.includes('"reason": "support"'), "docs/decisions.md documents the support reason");

console.log(fails.length ? `License contract: ${fails.length} failed` : "License contract: all checks passed");
process.exit(fails.length ? 1 : 0);
