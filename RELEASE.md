# Release record — 8 December 2026

| Status | Evidence |
| --- | --- |
| BUILT | Six chapters, complete reading mode and a 24-moment atlas with evidence; three-moment letter composer with text, PNG and hash-link exports. Edition `2026-12-06-v1`. |
| VERIFIED | Local production build/typecheck, 19 Playwright checks on the integrated build, and 7 targeted rechecks on the final app. The deployed main path and recorded video were exercised in a fresh Edge session. |
| DEPLOYED | [Public documentary][site] on GitHub Pages, built from [`d461d28790e6f980c908da4279b37feec61c797a`][commit] by [Actions run `47972626662`][run]. The new repo and public URLs were checked without relying on a signed-in viewing session. |
| SUBMISSION_READY | [Entry fields and owner steps](SUBMISSION.md), [playable video][player], [direct MP4][mp4], [screenshot][screenshot], and [social preview][social]. |
| SUBMITTED | Not submitted. Public Yard roster explicitly showed `@smkzz` checked in. The available browser was signed out of Hackyard; there is no entry receipt. |

## Verified behavior

- Six chapters by keyboard with visible focus, closing, reduced motion, muted default, opt-in sound control, evidence dialog Escape and focus return, atlas filters, and static subpath navigation.
- Three carried moments with explicit removal, optional hope, text and PNG downloads, invalid-share recovery, storage-disabled operation and no dependence on third-party requests for composition.
- On the public subpath, the six chapters and capsule flow worked, including a readable 1200×630 download with the public project URL. The fixed share fixture exported the same 1,939 bytes locally and on the public build: SHA-256 `dd0d1b4d9e0c6aff790aa2315145fbd25d31f839e83fd75a081285250990b1b0`.
- The direct MP4 returned HTTP 200 as `video/mp4` and matched the committed bytes. The public player played and sought to the capsule export segment. The 91.32-second silent recording includes captions and a transcript; it shows the real local build.
- Opening and atlas checked at 360, 390, 768 and 1440 CSS px. The opening made five same-origin requests, totaling 355,515 bytes of uncompressed response bodies in the local production preview, with no first-screen video request. Initial JavaScript was about 92 kB gzip and the shared journey photo is under 50 KiB.

## Limits

Edge/Chromium was used for browser verification. No second engine was installed or tested. The zoom check used 720 CSS px as a 200% reflow proxy, not a native browser zoom or accessibility certification. An initial network load is required. Incremental spending: zero. See the [model declaration](SUBMISSION.md#model-declaration) and [evidence register](EVIDENCE.md).

[site]: https://smkzz.github.io/humanity-2026/
[commit]: https://github.com/Smkzz/humanity-2026/tree/d461d28790e6f980c908da4279b37feec61c797a
[run]: https://github.com/Smkzz/humanity-2026/actions/runs/47972626662
[player]: https://smkzz.github.io/humanity-2026/demo.html
[mp4]: https://smkzz.github.io/humanity-2026/demo.mp4
[screenshot]: https://smkzz.github.io/humanity-2026/project-screenshot.jpg
[social]: https://smkzz.github.io/humanity-2026/social-preview.png
