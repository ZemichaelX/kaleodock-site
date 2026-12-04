/**
 * Edit mode layout. The dock never moves when Edit is clicked: it stays where
 * it is and switches into its edit state. The tray is a separate glass panel
 * that rises in above it, TRAY_GAP px clear of the dock's top edge.
 *
 * The dock publishes its top edge (distance from the bottom of the viewport)
 * as the CSS variable --kdock-top; the tray sits on it. No measuring in the
 * tray, no shared motion values, nothing that moves the dock.
 */

/** Gap between the dock's top edge and the tray's bottom edge while editing. */
export const TRAY_GAP = 12;

/** Distance from the bottom of the viewport to the dock's bottom edge. */
export const DOCK_BOTTOM = 12;

/** The tray's short rise and fade, in and out. */
export const TRAY_SPRING = { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.8 };
