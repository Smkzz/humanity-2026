# Final creative pass

## Baseline and competition

- Started the `final/trailer` branch from public `main` at [`793fe08`](https://github.com/Smkzz/humanity-2026/commit/793fe083fd887d407c13dc5b03e5501ff88f47c9); Pages was serving [`426f2be`](https://github.com/Smkzz/humanity-2026/commit/426f2be04ea6b2fbb3fb9c49d2eed3d862de154c), [run `48037518935`](https://github.com/Smkzz/humanity-2026/actions/runs/48037518935). The 80.88-second walkthrough, transcript, screenshot and writeup are recoverable from that history. The walkthrough remains available on its original URLs.
- The [live Yard #8 rules](https://hackyard.tech/yards/yard-8) confirm the solo build window (December 7, 18:00 UTC to December 11, 18:00 UTC), public repo and working demo requirement, and 500-character writeup limit. A real public source is allowed, and the writeup must explain how visitors load their own data. `@smkzz` appears checked in. A complete top-three rank of other builds is required for Champion eligibility; judging closes December 13 at 22:00 UTC.
- The [original sprint's provenance](SPRINT.md#eligibility-and-baseline) supports the development window: the working directory was empty after kickoff and the recorded commits are in-window. This is not an organizer ruling or verification of work outside the available records. No underlying Git history was altered.
- Fresh Edge captures and byte samples are in local `artifacts/trailer-baseline-XxXP37/`. The public opening fetched five same-origin responses (370,479 decoded body bytes) at both 390 and 1440 CSS px, with no video request.

## Frozen capsule fixtures

The shared trio is `artemis-ii,speech-bci,sei-whale` with `h=share-opportunity`. Versioned text includes the original wording for its recipe; current evidence panels are not a frozen historical source list.

| Edition | Bytes | SHA-256 |
| --- | ---: | --- |
| `2026-12-06-v1` | 1,939 | `dd0d1b4d9e0c6aff790aa2315145fbd25d31f839e83fd75a081285250990b1b0` |
| `2026-12-06-v2` | 1,953 | `2e1aa08dd6fc561e5894a502f8451e7c83efe628e742a1e1cf739024a70ad9da` |
| `2026-12-06-v3` | 1,643 | `a508362f30dffdd6bf1de7e2b7421f3c58004bfda473d1c032c647433d6afd4a` |

## What the competition makes clear

The public Overhead pitch makes the experience about the visitor from the first input: their town. Recount makes adding real data almost as simple as a paste. The Denominator turns its sources and uncertainty into part of the product. Those entries can make personal relevance or proof of value apparent sooner.

HUMANITY's strongest differentiators are the letter addressed to an imagined reader, the visitor's responsibility for what stays in it, and the range of verifiable stories told through actual documentary images, a named participant's words, and qualitative timelines. The three risks are that the earlier walkthrough explains before it invites, evidence and navigation can compete with a chapter's emotional beat, and the import route still asks for more preparation than a paste or a single place name. Keep the deep evidence and local file option; spend this pass primarily on the competition cut.

I opened Overhead in a real mobile-width browser: its opening asks for one town or postcode, while offering an offline sample. I did not compare timing or make a judging prediction. The other comparisons are to their current public pitches, not a feature-by-feature test.

## Independent first visit

A separate AI reviewer used a fresh Edge context on the baseline without a walkthrough. The premise and the Begin button made sense in the first viewport. Three things did not: the opening did not say the letter could be kept; the first carry control came after the Home photo, narration and detail stepper; and the third choice did not offer a nearby way to finish. The reviewer mistook the detail **Next** for a chapter advance. Casey's story and the eventual portrait both landed well. This is observed browser behavior and qualitative AI feedback, not a human usability study.

## Selection and editorial assessment

I chose the new 85.8-second competition cut. The original 80.88-second walkthrough is better when the viewer needs a straight product tour and remains unchanged. The trailer uses silence, gives Earthset three seconds before asking its question, contrasts Casey Harrell's agency with the scale of the Gaia reconstruction and decades of sei whale protection, makes the swap visible, and ends on the actual downloaded card. The import beat is intentionally brief; the player transcript and old walkthrough supply more context. The main site now says up front that you keep the letter, puts Home's lead choice before the detail control, names details distinctly, and offers **Write my letter** after the third choice without stopping exploration. The composition inputs and renderer were not changed.

Ratings use the owner's rubric. The 87/100 baseline is the previous sprint's subjective assessment; the comparison here evaluates the release and its presentation, not measured retention or judges' preferences.

| Criterion | Weight | Baseline | Final (out of 10) | Reason |
| --- | ---: | ---: | ---: | --- |
| Emotional impact | 25% | 8.5 | 9 | The new cut pauses before the question, then holds the illustrative visitor's finished thought before the closing title. |
| Originality and memorability | 20% | 8.5 | 8.5 | The letter is the same original idea; the trailer makes it clearer, not different. |
| Craftsmanship | 15% | 8.5 | 9 | Readable caption band, one visual rhythm per beat, named detail controls, and a clear route to the finale. Small desktop interface text in video is still best at full screen. |
| Wrapped alignment | 15% | 9 | 9 | The three choices, real data, local import, and card were already present. |
| Personal relevance and shareability | 10% | 9 | 9.5 | The draft is easier to reach at the point of decision; actual note and card are shown, and the link boundary is explicit. |
| Factual credibility | 10% | 9 | 9 | The cut keeps the one-participant qualification, the distinction between a photo and a reconstruction, and date meanings. No new catalogue material. |
| Technical reliability | 5% | 9 | 9 | Frozen content, same exports and static hosting. Independent testing and emulation still do not cover physical phones. |

**Weighted assessment: 87 → 89.5/100**. These are editorial judgments, not evidence that viewers will feel the same way. No human volunteers participated.

## Qualification before release

- `npm run build` and all 36 Playwright tests passed. The new history regression covers Back → Forward → Escape on an open atlas evidence panel. Previously that sequence could leave the atlas; only a user dismissal may now request a history step.
- Separate Chrome and Windows Playwright WebKit checks passed the six chapters, atlas filter, evidence history, explicit swap, Unicode personal line, byte-identical preview/download, three frozen text fixtures, local import and PNG download, video playback and seeking. Both engines also passed those checks with mobile viewport/touch settings. Firefox's Playwright process crashed before loading a page; Firefox, iOS Safari and physical phones remain unverified.
- The new video is 85.8 seconds, 1920 × 1080 H.264, 2,310,001 bytes, faststart, with no audio track. The final MP4's SHA-256 is `9f7d271949f049405996105d5b3bf00b1043ddab07736fd73be3ff39b01962e4`. I reviewed actual MP4 frames, including corrected two-line captions, rather than only the edit project. Footage predates the small label/navigation polish and shows the same selection, letter, and import behavior.
- [NASA Earthset](https://www.nasa.gov/image-article/earthset/) is a photograph. [ESA Gaia](https://www.esa.int/media/about-us/directorates/science/gaia/the-milky-way-galaxy-and-its-neighbours-face-on) is a face-on visualization reused with its original attribution and CC BY-SA 3.0 IGO terms. The [Nature Medicine paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC13375540/) supports the investigational, one-participant framing. The [NOAA chronology](https://www.fisheries.noaa.gov/species/sei-whale) is separate from the 2026 Red List reassessment and does not establish causation. No new events, recreated speech, third-party soundtrack, or outside spending.
