import type { WidgetId } from "@/lib/scenes";

/**
 * Where "Add to dock" goes from /widgets (no playground there): a link home
 * with ?add=<widget>, which the home page reads once (AddFromQuery) and then
 * clears. /?add=clock and so on.
 */
export const addHref = (family: WidgetId) => `/?add=${family}`;
