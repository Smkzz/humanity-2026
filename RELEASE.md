# Release record — 8 December 2026

| Status | Evidence |
| --- | --- |
| BUILT | The existing six-chapter documentary and 24-moment atlas remain the default. Optional [Bring your own year][bring] validates a local JSON file and shows three dated moments, then a card with PNG and text downloads. |
| VERIFIED | Production build/typecheck; 25 Playwright tests in Edge, then targeted legacy-letter and import rechecks. The final public subpath, template import, card exports, capsule links, keyboard disclosure, and video playback were verified in fresh browser contexts. |
| DEPLOYED | [Public documentary][site] on the existing free GitHub Pages site, built from [`60dcffbfe84a9a5334fca9a3eb35dd1798fd3bf3`][commit] by [successful Actions run `47988638068`][run]. |
| SUBMISSION_READY | [451-character writeup and model declaration](SUBMISSION.md), [demo and transcript][player], [direct MP4][mp4], [screenshot][screenshot], [social preview][social], and [JSON template][template]. |
| SUBMITTED | Not submitted, as requested. The public roster showed `@smkzz` checked in. No organizers contacted and no votes cast. |

## Verified behavior

- The live [template][template] matched the checked-in bytes. A two-event import was rejected; the downloaded template advanced through three spotlights with heading focus, then exported a 1200×630 PNG and text. Leaving the mode cleared it. Local tests cover invalid or oversized files, malformed dates and leap years, text and URL limits, no cross-origin import requests, and 360 CSS px reflow.
- **Related moments** is initially collapsed. Enter opens it, Space closes it, Tab skips the hidden controls, and Escape returns from related evidence to the exact opener. Lead evidence and Carry forward remain available without expansion.
- I opened the [Rubin–Riemann–speech BCI capsule][date-fixture]'s downloaded 1200×630 PNG. The correctly associated labels were **Announced**, **Announced**, and **Study published**, respectively, with no clipping. The card still says the ten-year Rubin survey began rather than finished, distinguishes formal certification from ongoing human understanding, and identifies the speech BCI as investigational and studied in one participant.
- New letters use composition edition `2026-12-06-v2` for complete hope sentences; their [share links][v2] retain schema `v=1`. The [legacy fixture][v1] still exports exactly the same 1,939 bytes on the public build: SHA-256 `dd0d1b4d9e0c6aff790aa2315145fbd25d31f839e83fd75a081285250990b1b0`. The curated facts, sources, and edition cutoff did not change.
- The public MP4 returned HTTP 200 as `video/mp4` and matched the release bytes. It is a 76.04-second, 1280×720 silent recording with captions and a transcript. Playback and seeks into the import (~0:46) and actual downloaded PNG (~1:08) worked on the public player.

## Limits

Imported events are user supplied and not independently verified. They stay in page memory and have no reproducible link; share their files instead. The PNG shows three spotlights, while text includes every imported event. Browser verification used Edge/Chromium only. Initial assets require a connection; there is no offline install. The demo uses illustrative template data and was recorded on the local production preview before two cosmetic button/status tweaks. No paid service or account is needed.

[site]: https://smkzz.github.io/humanity-2026/
[commit]: https://github.com/Smkzz/humanity-2026/tree/60dcffbfe84a9a5334fca9a3eb35dd1798fd3bf3
[run]: https://github.com/Smkzz/humanity-2026/actions/runs/47988638068
[bring]: https://smkzz.github.io/humanity-2026/#/bring
[template]: https://smkzz.github.io/humanity-2026/my-year-template.json
[date-fixture]: https://smkzz.github.io/humanity-2026/#/capsule?v=1&edition=2026-12-06-v2&m=rubin-lsst,riemann,speech-bci&h=understand-more
[v1]: https://smkzz.github.io/humanity-2026/#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity
[v2]: https://smkzz.github.io/humanity-2026/#/capsule?v=1&edition=2026-12-06-v2&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity
[player]: https://smkzz.github.io/humanity-2026/demo.html
[mp4]: https://smkzz.github.io/humanity-2026/demo.mp4
[screenshot]: https://smkzz.github.io/humanity-2026/project-screenshot.jpg
[social]: https://smkzz.github.io/humanity-2026/social-preview.png
