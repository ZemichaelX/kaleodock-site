import "server-only";
import { INSTALLER_URL } from "@/lib/launch";
import { IS_PRODUCTION } from "@/lib/paddle";

/**
 * The license email, through a Loops transactional email (LOOPS_API_KEY and the
 * template's ID, LOOPS_LICENSE_EMAIL_ID). The template (emails/license-key.html)
 * uses two data variables: licenseKey and downloadUrl. The idempotency key makes
 * Loops send it once per purchase even if this runs twice.
 */
export async function sendLicenseEmail(to: string, licenseKey: string, transactionId: string, idempotency = `license-${transactionId}`) {
  const apiKey = process.env.LOOPS_API_KEY;
  const transactionalId = process.env.LOOPS_LICENSE_EMAIL_ID;
  if (!apiKey || !transactionalId) throw new Error("LOOPS_API_KEY or LOOPS_LICENSE_EMAIL_ID is not set");
  // Local tests point this at a mock (never in production).
  const base = (!IS_PRODUCTION && process.env.KD_TEST_LOOPS_API) || "https://app.loops.so";
  const res = await fetch(`${base}/api/v1/transactional`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // A resend by support passes its own key: with the purchase's, Loops would answer 409 and send nothing.
      "Idempotency-Key": idempotency,
    },
    body: JSON.stringify({ transactionalId, email: to, dataVariables: { licenseKey, downloadUrl: INSTALLER_URL } }),
    cache: "no-store",
    // KD-124 round 1P: with Paddle or Loops silent this hung for over 45 s; 8 s, as the widget request.
    signal: AbortSignal.timeout(8000),
  });
  // 409: Loops already sent this idempotency key.
  if (!res.ok && res.status !== 409) throw new Error(`Loops transactional ${res.status}`);
}
