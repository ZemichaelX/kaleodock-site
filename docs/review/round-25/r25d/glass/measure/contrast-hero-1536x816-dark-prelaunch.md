# Contrast and overflow check

1 jobs, 112 frames, 11321 text and icon measurements. **0 failing measurements** (0 element and state pairs), **0 sideways-scroll failures**.

Not measured (summed over frames): 14880 hidden, 2930 faded below 10% opacity, 15274 outside the viewport or clipped, 910 covered by another element, 357 with no ink on screen; 0 failing measurements over the hero in the middle of its wallpaper's crossfade (25% to 75%), not counted; 5 failing measurements of text in a panel fading in or out as a whole, and 9 in disabled controls, not counted.

## Failing elements by route

Unique element and state pairs that fall below their ratio at least once (all sizes).

| Route | pre-launch light | pre-launch dark | launched light | launched dark | Worst |
|---|---:|---:|---:|---:|---:|
| / | 0 | 0 | 0 | 0 | - |

## Job notes

- hero / 1536x816 dark prelaunch: phone menu: no visible opener (.topnav-menu) at this size
