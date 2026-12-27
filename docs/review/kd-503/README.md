# KD-503: the Seven moods desk's dock changes with the wallpaper under it

Filmed on the page's frame clock (16.7 ms per frame), light system, the desk in view, one frame
every 50 ms after the key. Top row: main (06fa239). Bottom row: this branch.

| Sheet | What it shows |
| --- | --- |
| `moods-game-to-focus-390x844.jpg` | Game to Focus on a phone |
| `moods-focus-to-game-390x844.jpg` | Focus to Game on a phone |
| `moods-game-to-focus-1440x900.jpg` | Game to Focus at 1440 |
| `moods-focus-to-game-1440x900.jpg` | Focus to Game at 1440 |
| `moods-three-keys-50ms.jpg` | Night, then Game, Chill and Focus 50 ms apart (this branch only) |

## When the dock changes

The chosen card's name changes in the first frame on both builds (50 ms).

| Switch | Main: dock changes at | New wallpaper then | This branch: dock changes at | New wallpaper then |
| --- | --- | --- | --- | --- |
| 390, Game to Focus | 50 ms | 0% | 150 ms | 61% |
| 390, Focus to Game | 50 ms | 1% | 150 ms | 61% |
| 1440, Game to Focus | 50 ms | 30% | 150 ms | 67% |
| 1440, Focus to Game | 50 ms | 47% | 100 ms | 61% |

The dock changes in the frame the new wallpaper's layer passes half (between the 50 ms samples
above), with the widgets and the Island, which crossfade over the same frames.

## Three quick keys

Night, then Alt + 2, 4 and 1 (Game, Chill, Focus):

| Keys apart | 390 | 1440 |
| --- | --- | --- |
| 50 ms | Night until Focus's wallpaper passes half, then Focus | Night, Chill for one sample (its wallpaper was past half), then Focus |
| 150 ms | Game, Chill, Focus in turn | Game, Chill, Focus in turn |
| 300 ms | Game, Chill, Focus in turn | Game, Chill, Focus in turn |

The dock ends on Focus, the last key, every time.
