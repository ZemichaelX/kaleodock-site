# Widget layout rules (Kaleo Dock)

Written 2026-12-07, before the layout pass over all widgets. Sizes stay S, M and L (owner decision: "XL" means our L).

## What the best systems do

**Apple (Human Interface Guidelines, Widgets; WWDC20 "Design great widgets")**
- Margins: 16 pt for most widgets. Use 11 pt where content sits in shapes (platters, circles, buttons). Mac desktop widgets use smaller margins.
- Shapes near the edge use concentric corners (inner radius = outer radius minus margin).
- Text 11 pt or larger.
- Small: one piece of information, one tap target, at most four pieces of information. Larger sizes add layers of information and actions.
- Don't expand a small widget's content to fill a larger size. Each size is designed for its own job.
- Balance density. Sparse layouts make a widget feel unnecessary; dense ones aren't glanceable. Essential information at a glance, details on a longer look.
- Show only what serves the widget's main purpose, even in large.
- Layout patterns: a big-text layout for a number or one word, a three-line text layout, and a chart layout for data over time.
- A logo only when the widget gathers from several sources, top right. No app icon.
- Sizes in pt: Mac and iPad small about 158 to 170, medium about 338 to 378 by 158 to 170, large square, extra large about twice the large width.

**Microsoft (Windows 11 widget design fundamentals)**
- 16 px margin on every widget. The default header takes a 48 px band at the top.
- 4 px gutter between elements in containers. All spacing and sizing in multiples of 4.
- Small: one interaction or one key fact, 1 touch target. Medium: 2 to 3 targets. Large: no more than 3 to 4 targets, or one immersive image or topic.
- Type ramp: Caption 12/16, Body 14/20, Body Large 18/24, Subtitle 20/28, Title 28/36.
- Separate light and dark designs per size. Text AA: 4.5:1 normal, 3:1 large.
- Avoid forcing a large widget's features into the small size.

**Android (Material 3 canonical widget layouts, Jetpack Glance)**
- Pick a canonical layout first (text, list, grid, toolbar, image). Decide what hides as the widget shrinks.
- Use one type scale so type steps consistently between sizes.
- Extra room is used for a real control (a 48 dp button) or another row or column, not for padding.
- Text layouts for concise content; lists for headlines, to-dos, messages.

**Widget apps**
- Widgetsmith: every type comes in small, medium and large and can be clear or frosted. The sizes show different content, not scaled copies.
- lumabar: each widget has a light and a dark design, and data widgets often have a chart variant next to a number variant (Stripe and Stripe Chart).
- Raycast: no desktop widgets, but its lists set the bar for density: icon, title, one line of detail, a right-aligned value, nothing else.

## Our rulebook

**Sizes and padding**
- S 164 x 164, padding 12 (our tight margin, close to Apple's 11). M 344 x 164 and L 344 x 344, padding 16.
- Radii nest: S 24, M and L 28, wells 12, small wells 8.
- Wells (inset boxes) pad 12 left and right, 10 top and bottom.

**Spacing scale**
- 4: a value and its own unit or caption.
- 8: items inside a group (rows of a list, label and control, chips).
- 12: between groups in L.
- 16 and 24: only as the flexible gap.
- One flexible gap per layout, or equal flexible gaps around one centred block. Limits between sections: S 40, M 36, L 40 (plus or minus 2). These are the limits the library was checked against in the December pass.

**Three zones, always**
- Header, pinned top: 16 px Fluent icon, Text/Label title, at most one chip on the right.
- Footer, pinned bottom: caption, chips or controls.
- Body, between them. One block: centred with equal optical gaps. Several sections: evenly spread, each gap 12 to the size limit above. A list: rows 8 to 22 apart. Never let three or more items float with leftover gaps above the limit.

**Content per size**
- S: one fact, up to four pieces of information, one target. Value plus caption, or one visual plus caption.
- M: the fact plus context: up to 3 rows, 2 to 3 targets.
- L: layers: up to 5 list rows or 3 sections, 3 to 4 targets.
- Sizes relate: the same header in every size, S's fact is M's first fact, L adds layers. No scaled-up copies.

**Type per size**
- Hero value: S Display/XL 48 (Display/L 36 if the value has 5 or more characters), M Display/L 36 (Display/XL 48 when it is the only value), L Display/L 36 or XL 48.
- Section values: Display/S 18. Row titles: Text/Label or Text/Title. Labels Text/Label 12. Captions Text/Caption 11 (never smaller).

**Optical alignment**
- Display styles use cap-height leading trim, so gaps are measured from the top of the numbers, not from empty line height.
- Big numbers sit on the left padding edge; units ride the baseline 4 px after the number.
- Icons are 16 px next to 12 px labels and are centred on the label's line.

**Filling space with something useful**
- If a gap passes its limit, add the most useful missing fact from the widget's own data, in this order: change or trend, the next item, time context (until or since), a small chart of today, one more list row.
- Or step the hero up one type size when it is the only value.
- Never stretch content, never add decoration, never repeat data shown elsewhere in the widget.

**Chips**
- Status chip top right in the header. Footer chips bottom left. S shows one chip at most.
