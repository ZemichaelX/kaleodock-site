# Round 52 - Export progress at launch (set 261:26352)

Windows can't read another app's export progress, so the widget shows a file being written: name, size so far and speed. No percentage, page count, progress bar or time left anywhere.

## Properties
- State: Writing (all 32 original variants, every style and tone), Paused, Done. Paused and Done are S, M, L, Dock in Clear, Light and Dark (other styles being added).
- Another export (BOOLEAN, default off, Another export#1167:0): shows "+1 more" when two files are written at once. S: right of the speed line. M: header, after the Writing chip.

## Writing
- Live cue: Chip Kind=Success with dot, label "Writing", same Chip as Live timer's Live chip. S and M: header right. L: in the writing row. Dock: an 8 px dot alone in place of the upload icon.
- S: header icon + Writing chip; "412 MB" big; footer "Trailer_v3.mp4" / "18 MB/s".
- M: header "Exporting" + Writing chip; row video icon, "Trailer_v3.mp4", "18 MB/s", "412 MB written"; footer "Started 21:26, 3 exports today".
- L: header "Exports", chip "3 today"; three soft wells sharing the height above Open folder: Trailer_v3.mp4 Writing / 412 MB written, 18 MB/s; Poster_final.png Done / Done 20:52, 8.4 MB; Brochure_A5.pdf Done / Done 20:48, 3.1 MB. Icons by file type: Kitset/video, Kitset/image, Kitset/file-pdf.
- Dock: dot, "412 MB", "18 MB/s".
- Clear Light / Dark ids: S 261:25793 / 261:26089, M 261:25805 / 261:26100, L 261:25827 / 261:26115, Dock 261:25889 / 261:26150.

## Paused - a file that hasn't grown for 10 s
- Chip Kind=Neutral, no dot, label "Paused"; speed reads 0 MB/s. Dock: no dot, upload icon back, "412 MB", "paused".
- Light: S 1169:54220, M 1169:54243, L 1169:54271, Dock 1169:54321. Dark: S 1169:54327, M 1169:54349, L 1169:54377, Dock 1169:54427.

## Done
- S: "Exported", "1.2 GB", "Trailer_v3.mp4, 21:40", Open folder. Light 1167:54170, Dark 1167:54252.
- M: "Exported", row "Trailer_v3.mp4" Done / "1.2 GB, done 21:40", Open folder. Light 1167:54188, Dark 1167:54270.
- L: first row Done / "Done 21:40, 1.2 GB", Open folder. Light 1167:54211, Dark 1167:54293.
- Dock: check-circle, "1.2 GB", "done". Light 1167:54245, Dark 1167:54327.

## Instances
- Creative desk 263:43334 (1440) and 263:43739 (390), with the Writing chip; showcase 262:26405, 262:26634 (M) and 262:26544, 262:26733 (Dock).
- Render queue (coming soon) unchanged on purpose.
