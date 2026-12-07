/**
 * Launch switch, in one place (round 13).
 *
 * Until the app is out, every Buy and Download trial button reads "Get the
 * launch email" and leads to the signup form; the hero, pricing and footer show
 * the form itself. Set LAUNCHED to true at launch and every button, chip and
 * line goes back to buying and downloading.
 */
export const LAUNCHED = false;

/**
 * Loops form endpoint (public by design: it is the form's own post URL). Set
 * NEXT_PUBLIC_LOOPS_FORM_URL in .env.local and in Vercel. Without it, the
 * signup form and the buttons that lead to it are hidden, so nothing breaks.
 */
export const LOOPS_FORM_URL = process.env.NEXT_PUBLIC_LOOPS_FORM_URL ?? "";

/** True when the launch email signup can show. */
export const signupOpen = !LAUNCHED && Boolean(LOOPS_FORM_URL);
