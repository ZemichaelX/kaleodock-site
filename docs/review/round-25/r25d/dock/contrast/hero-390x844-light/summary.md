# Contrast and overflow check

1 jobs, 88 frames, 1787 text and icon measurements. **0 failing measurements** (0 element and state pairs), **0 sideways-scroll failures**.

Not measured (summed over frames): 11989 hidden, 763 faded below 10% opacity, 8323 outside the viewport or clipped, 1567 covered by another element, 68 with no ink on screen; 0 failing measurements over the hero in the middle of its wallpaper's crossfade (25% to 75%), not counted; 8 failing measurements of text in a panel fading in or out as a whole, and 0 in disabled controls, not counted.

## Failing elements by route

Unique element and state pairs that fall below their ratio at least once (all sizes).

| Route | pre-launch light | pre-launch dark | launched light | launched dark | Worst |
|---|---:|---:|---:|---:|---:|
| / | 0 | 0 | 0 | 0 | - |

## Job notes

- hero / 390x844 light launched: control center: no visible opener (#top [aria-label*="Opens quick settings"], #top [aria-label*="Opens the tray menu"]) at this size; calendar flyout: no visible opener (#top button[aria-label*="alendar"]) at this size; notifications flyout: no visible opener (#top button[aria-label*="otification"]) at this size
