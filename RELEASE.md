# Release record — A letter to 2126, 8 December 2026

| Status | Evidence |
| --- | --- |
| BUILT | Six chapters and 24 sourced moments. Choose three, explicitly swap any one, and reveal a portrait letter with an optional personal line. [Bring your own year][bring] accepts a local JSON file and lets you pick your own highlights. |
| VERIFIED | Production build, 34 Playwright tests in Edge, and two focused reruns after small polish. Production-subpath checks and actual downloads passed. |
| DEPLOYED | [Public documentary][site] on the existing free GitHub Pages site, built from [`426f2be04ea6b2fbb3fb9c49d2eed3d862de154c`][commit] by [successful Actions run `48037518935`][run]. |
| SUBMISSION READY | [453-character writeup and model declaration](SUBMISSION.md), [demo and transcript][player], [direct MP4][mp4], [screenshot][screenshot], and [JSON template][template]. Available records support the build window; see [eligibility evidence](SPRINT.md#eligibility-and-baseline). |
| SUBMITTED | No. The public roster showed `@smkzz` checked in. No organizers contacted and no votes cast. |

## Verified behavior

- On the final public build, an emulated touch visit carried moments from the chapters, swapped Gaia for the sei whale, wrote a line, and downloaded the 1080 × 1350 portrait and letter. The PNG matched the actual preview byte for byte. The [v3 link][v3] preserved choices and preset hope, excluded the line, and worked in a fresh context. The line was absent from tested storage. No cross-origin requests or unhandled errors occurred during that visit.
- Public [v1][v1] and [v2][v2] letters (plus the v2 alternate no-hope trio) matched all three historical text hashes in [SPRINT.md](SPRINT.md#eligibility-and-baseline). The original 1200 × 630 renderer remains for those editions. Current evidence shows the corrected *Nature Medicine* journal; only historical output retains the historical label.
- The live [template][template] matched the repository file. A custom trio rendered in date order and exported the selected moments as a 1200 × 630 image; text retained all imported events. Reload cleared imported data. Automated checks covered import rejection cases, swap cancellation and focus, collapsed evidence controls, Unicode, maximum-length notes, stalled font readiness, and capability-gated native file sharing with cancellation simulated.
- Checked mobile/tablet/desktop layouts at **320, 375, 390, 430, 768 and 1440 CSS px** across all major routes, plus keyboard controls, reduced motion, and subpath routing. Details and local visual comparisons are in [SPRINT.md](SPRINT.md).
- The opening fetched five same-origin responses at 390 and 1440 px: **370,479 decoded bytes**, versus 360,693 before the sprint. These are response-body sizes, not transferred bytes. Neither the demo nor Gaia media loaded on the opening. The public MP4 matched the checked-in 1,474,905 bytes; the 80.88-second silent recording played and could seek to the final card. Captions have a transcript and asset credits.

## Rollback

The preceding public app is [`60dcffb`](https://github.com/Smkzz/humanity-2026/commit/60dcffbfe84a9a5334fca9a3eb35dd1798fd3bf3) ([Pages run `47988638068`](https://github.com/Smkzz/humanity-2026/actions/runs/47988638068)), with the pre-sprint `main` at `8bbd6c0`. If rollback is needed before other app changes land, create and push a normal `git revert 426f2be` on `main`, update this record, and wait for the resulting Pages run. Verify the old opening, demo and v1/v2 fixtures live. Don't force-push or backdate history. That rollback would also remove v3 link support until the sprint release is restored.

## Limits

Browser checks used Edge/Chromium and touch emulation, not physical phones or other engines. No external native share destination was exercised. No human usability sessions were conducted. Imported events are not independently verified and have no reproducible link. Initial load needs a connection; no account, archive, tracking, or paid service was added. Manual entry, other import formats, and new narration/audio were left out.

[site]: https://smkzz.github.io/humanity-2026/
[commit]: https://github.com/Smkzz/humanity-2026/commit/426f2be04ea6b2fbb3fb9c49d2eed3d862de154c
[run]: https://github.com/Smkzz/humanity-2026/actions/runs/48037518935
[bring]: https://smkzz.github.io/humanity-2026/#/bring
[template]: https://smkzz.github.io/humanity-2026/my-year-template.json
[v1]: https://smkzz.github.io/humanity-2026/#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity
[v2]: https://smkzz.github.io/humanity-2026/#/capsule?v=1&edition=2026-12-06-v2&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity
[v3]: https://smkzz.github.io/humanity-2026/#/capsule?v=1&edition=2026-12-06-v3&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity
[player]: https://smkzz.github.io/humanity-2026/demo.html
[mp4]: https://smkzz.github.io/humanity-2026/demo.mp4
[screenshot]: https://smkzz.github.io/humanity-2026/project-screenshot.jpg
