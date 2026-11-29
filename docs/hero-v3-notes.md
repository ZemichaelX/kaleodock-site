# Hero v3 - glass material notes (from Figma)

- Base in Figma: native Glass effect (real refraction, depth, dispersion, light angle).
- Layers on top, per scene: light-side inner highlight, darker far edge, contact shadow cast away from the light; hairline gradient rim (bright on the light side, scene accent, faint cool split).
- Light direction per scene: Focus and Stream from the top, Game and Chill from the right, Night from below. Window shadows follow the same direction.

## CSS translation hint
backdrop-filter: blur(6px) plus an SVG displacement filter (or WebGL) for refraction; 1px border with a linear-gradient border-image (light side, accent, cool, accent); inset box-shadows for the highlight and the darker far edge; outer shadow offset away from the light.

Note: the owner now wants the default to be a cleaner, clearer liquid glass than v3's Prism glass. Prism stays as an option.
