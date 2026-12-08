# Widget layout rules (Kaleo Dock)

Rewritten 2026-12-08 as a strict spec after the measured audit. Sizes S, M and L. The same spec is drawn in Figma: Foundations page, section "Widget spacing".

## Three slots
- Header, pinned to the top: 16 to 20 px Fluent icon, Text/Label title, at most one chip on the right.
- Body, right under the header, aligned to the top. It fills the height, so spare space collects at its bottom as one calm area.
- Footer, pinned to the bottom: caption, chips or controls. Optional.
- Rows are never spread with space-between.

## Per size
| Size | Tile | Inset | Header to body | Inside the body | Hero | Value in a ring | Phrase as hero |
|---|---|---|---|---|---|---|---|
| S | 164 x 164 | 16 | 12 | 8 | Display/L 36 | 26 | Display/S 18 |
| M | 344 x 164 | 16 | 12 | 8 | Display/L 36 | 26 | Display/S 18 |
| L | 344 x 344 | 16 | 16 | 12 | Display/XL 48 | 36 | Display/M 26 |

- Inset is measured from the outer edge. The 1 px rim sits inside the tile, so content starts at 17.
- Nothing comes closer than 16 to the glass edge. Art that bleeds is clipped by a frame that keeps the inset.
- Dock tiles follow the dock sheet, not this table.

## Gap scale: 0, 4, 8, 12, 16, 24, 32. Nothing else.
- 0 only for a label stacked over a small value. A label over a hero value gets 4. A caption over a value with a tall glyph ($, #) gets 8.
- The header-to-body gap is never smaller than any gap inside the body.

## Hero
- One hero style per size.
- Phrase as hero: three or more words, or a phrase that needs two lines, uses the phrase style.
- Value in a ring uses the ring style, because a 36 value breaks the ring.

## Spare space
One more fact, a bigger hero, or one calm area at the bottom of the body. Order for a new fact: change or trend, the next item, time context, a small chart of today, one more list row. Never decoration, never repeated data.

## Type ramp
11, 12, 13, 14, 18, 26, 36, 48, 64. Funnel Display and Funnel Sans only, except code text.

## Written exceptions
- Clock, Date, Analog clock, World clock: the time or date is the whole widget (Display/Hero 64 or a dial).
- Calculator: the result keeps a larger size.
- Word of the day: set as a type specimen.
- Chart row (Steps, Sleep, Water, Network speed, Stripe revenue, Sunrise and sunset, Week number): number and chart sit on the chart baseline; the calm area sits above them.
- Code text: JetBrains Mono for ports, hashes, regex, JSON and terminal lines (Dev servers, UUID, Regex tester, JSON formatter, Base64, Terminal, Colour codes, Port monitor, Git branch, Build status, Pull requests, Docker containers, Snippets, Colour picker). Approved by the owner.

## Detail view
The widget shows at its true S, M or L size, scaled uniformly, never stretched to fill the preview.
