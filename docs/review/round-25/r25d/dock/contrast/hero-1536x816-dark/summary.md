# Contrast and overflow check

1 jobs, 112 frames, 11265 text and icon measurements. **0 failing measurements** (0 element and state pairs), **0 sideways-scroll failures**.

Not measured (summed over frames): 14453 hidden, 3011 faded below 10% opacity, 14808 outside the viewport or clipped, 959 covered by another element, 227 with no ink on screen; 21 failing measurements over the hero in the middle of its wallpaper's crossfade (25% to 75%), not counted; 8 failing measurements of text in a panel fading in or out as a whole, and 10 in disabled controls, not counted.

## Failing elements by route

Unique element and state pairs that fall below their ratio at least once (all sizes).

| Route | pre-launch light | pre-launch dark | launched light | launched dark | Worst |
|---|---:|---:|---:|---:|---:|
| / | 0 | 0 | 0 | 0 | - |

## Job notes

- hero / 1536x816 dark launched: phone menu: no visible opener (.topnav-menu) at this size
