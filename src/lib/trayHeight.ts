/**
 * Edit mode layout. The dock never moves when Edit is clicked: it stays where
 * it is and switches into its edit state. The tray is a separate glass panel
 * that rises in above it, TRAY_GAP px clear of the dock's top edge.
 *
 * Both live in the hero desktop (Dock.tsx renders the tray next to the bar).
 * The dock publishes its own size on that layer as the CSS variables
 * --kdock-w and --kdock-h (a ResizeObserver, never per frame), and the tray
 * takes the dock's width and sits on its top edge.
 */

/** Gap between the dock's top edge and the tray's bottom edge while editing. */
export const TRAY_GAP = 12;

/** Distance from the bottom of the hero desktop to the dock's bottom edge. */
export const DOCK_BOTTOM = 20;

/** The tray's short rise and fade, in and out. */
export const TRAY_SPRING = { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.8 };

/**
 * Round 16 (Figma 475:28950): a dock on the top edge sits below the site's top nav
 * (16px from the top, 60px tall, md up), 12px clear of it; the Island moves under it.
 */
export const DOCK_TOP = 16 + 60 + 12;
