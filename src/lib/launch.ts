/**
 * Launch switch, in one place (round 13).
 *
 * Until the app is out, every Get the app button reads "Get the launch email"
 * and leads to the signup form; the hero, pricing and footer show the form
 * itself. Set LAUNCHED to true at launch and every button opens the checkout.
 */
export const LAUNCHED = false;

/** Of the widgets that come with the app: "109 widgets at launch" before it, "109 widgets in the app" once it is out. */
export const IN_THE_APP = LAUNCHED ? "in the app" : "at launch";

/**
 * Loops form endpoint (public by design: it is the form's own post URL). Set
 * NEXT_PUBLIC_LOOPS_FORM_URL in .env.local and in Vercel. Without it, the
 * signup form and the buttons that lead to it are hidden, so nothing breaks.
 */
export const LOOPS_FORM_URL = process.env.NEXT_PUBLIC_LOOPS_FORM_URL ?? "";

/** True when the launch email signup can show. */
export const signupOpen = !LAUNCHED && Boolean(LOOPS_FORM_URL);

/**
 * Previews only: ?checkout=1 turns the checkout on before launch, so the sandbox
 * flow can be tested. In a production build this is the constant false, so the
 * switch is compiled out and can never work there.
 */
export const CHECKOUT_SWITCH_ALLOWED = process.env.NEXT_PUBLIC_KD_DEPLOY_ENV !== "production";

/** The installer behind the Download buttons. A placeholder until the real file is published. */
export const INSTALLER_URL = process.env.NEXT_PUBLIC_DOWNLOAD_URL || "https://kaleodock.com/download/KaleoDock-Setup.exe";

/**
 * Server-rendered pages that describe the checkout and license flow (/thanks, the
 * legal pages' new lines): shown at launch, and on previews already. Production
 * keeps today's wording until LAUNCHED is true.
 */
export const SHOW_CHECKOUT_FLOW = LAUNCHED || CHECKOUT_SWITCH_ALLOWED;

/**
 * The legal pages are drafts until launch: "(draft)" in their titles, the Draft chip and noindex,
 * out of the sitemap. At launch they are the terms in force, so they follow LAUNCHED (the owner
 * signs off the final text before flipping it).
 */
export const LEGAL_DRAFT = !LAUNCHED;
