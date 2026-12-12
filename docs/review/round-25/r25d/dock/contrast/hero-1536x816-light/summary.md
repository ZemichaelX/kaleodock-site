# Contrast and overflow check

1 jobs, 112 frames, 11030 text and icon measurements. **0 failing measurements** (0 element and state pairs), **0 sideways-scroll failures**.

Not measured (summed over frames): 15020 hidden, 2887 faded below 10% opacity, 14837 outside the viewport or clipped, 979 covered by another element, 222 with no ink on screen; 0 failing measurements over the hero in the middle of its wallpaper's crossfade (25% to 75%), not counted; 7 failing measurements of text in a panel fading in or out as a whole, and 9 in disabled controls, not counted.

## Failing elements by route

Unique element and state pairs that fall below their ratio at least once (all sizes).

| Route | pre-launch light | pre-launch dark | launched light | launched dark | Worst |
|---|---:|---:|---:|---:|---:|
| / | 0 | 0 | 0 | 0 | - |

## Job notes

- hero / 1536x816 light launched: phone menu: no visible opener (.topnav-menu) at this size
