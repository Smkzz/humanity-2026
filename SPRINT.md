# A letter to 2126: production sprint

## Eligibility and baseline

The [official Yard #8 rules](https://hackyard.tech/yards/yard-8) set the build window at **7 December 2026, 18:00 UTC to 11 December 2026, 18:00 UTC** (20:00 in Helsinki). Ideas can predate the window; the project code cannot. The Yard is solo, allows any AI model, requires real data and a story of at least three screens ending in a card, and asks the writeup to explain how visitors supply their own data. A public repo and a working demo video are required. Champion eligibility also requires the owner to rank a full top three from the other eligible builds they opened.

- The original development transcript records the project directory empty and not a Git repo at **8 December 01:51:39 UTC**. Its plan separates research inputs from original implementation and explicitly directs that implementation wait for kickoff. The later first commit was **8 December 02:39:35 UTC** (`d461d28790e6f980c908da4279b37feec61c797a`). Every author and committer timestamp in the pre-sprint history was inside the window. No pre-window project code was found in those records; this is not an official eligibility ruling or evidence about any unobserved work.
- The live roster marked `@smkzz` as checked in. No submission, organizer communication, or voting was performed during this sprint. The owner should verify any off-record development before making an eligibility attestation.
- Start point: local and remote `main` at `8bbd6c0318e1fddb72454fa3cd649d185856697e`. The live site was built from `60dcffbfe84a9a5334fca9a3eb35dd1798fd3bf3` by [Pages run 47988638068](https://github.com/Smkzz/humanity-2026/actions/runs/47988638068). Work started on `sprint/letter-to-2126`; original history remains reachable.
- Baseline production build and all 25 Playwright tests passed in Edge. Signed-out live captures at 1440 and 390 CSS pixels, representative v1/v2 downloads, and their URLs are in local `artifacts/sprint-baseline/`.

| Historical text export | Bytes | SHA-256 |
| --- | ---: | --- |
| v1: Artemis II, speech BCI, sei whale; share opportunity | 1939 | `dd0d1b4d9e0c6aff790aa2315145fbd25d31f839e83fd75a081285250990b1b0` |
| v2: same selections and hope | 1953 | `2e1aa08dd6fc561e5894a502f8451e7c83efe628e742a1e1cf739024a70ad9da` |
| v2: Rubin, Riemann, speech BCI; no hope | 2144 | `4a157d50473b7a768cdd783cd1a04c90e415c0b702e147480c245b041fce4ed6` |

Historical PNGs were also recorded at 1200 × 630. Browser font and rasterization differences are not treated as text or content changes.

## Creative benchmark

Read the public Yard writeups for Overhead, Recount and The Denominator. Overhead turns one familiar input (a town) into an immediately personal question about the sky. Recount demonstrates a clear import promise, and The Denominator keeps the evidence and uncertainty visible. The HUMANITY response is not another metric dashboard: the personal input is which moments you choose and what you want the next century to know about them.

## Internal review

These are editorial judgments using the owner's rubric, not Hackyard scores, a survey, or usability measurements. The independent AI review was source-based; it did not render the site. I separately inspected the real browser captures, used the draft and export flow, and compared the downloaded cards. No first-time human participants were recruited, and nothing here infers their reactions.

| Category | Weight | Baseline / 10 | Candidate / 10 | Evidence for the change |
| --- | ---: | ---: | ---: | --- |
| Emotional impact | 25% | 6.5 | 8.5 | The question leads instead of the masthead title. Harrell's account leads instead of the schematic. The reveal centers the visitor's words. |
| Originality and memorability | 20% | 7 | 8.5 | A dated letter to an imagined reader, not a dashboard. Earthset, Gaia and the recovery timeline give three different senses of distance and time. |
| Visual and interaction craftsmanship | 15% | 7 | 8.5 | One-row mobile header, actual portrait image preview, and explicit confirmation before replacement. |
| Wrapped alignment | 15% | 8 | 9 | Curated stories and imported years both lead to three choices and a card, rather than imposing three file positions. |
| Personal relevance and shareability | 10% | 5.5 | 9 | Own line takes the focal position. Share files intentionally; use a separate moments-only link when privacy matters. |
| Factual credibility | 10% | 8.5 | 9 | Corrected journal, original participant voice in text, distinct conservation systems, licensed graphic, same cutoff. |
| Technical reliability | 5% | 8.5 | 9 | Retained historic link output, tested the exact PNG blob, and added navigation, picker, and Web Share regressions. |

The independent review found the unlabeled mobile `0/3` ambiguous and the portrait's alternate text too generic. The candidate now labels the count **Letter** and names the chosen moments in the alternate text. The reviewer also traced a shared capsule's evidence deep link and noted that the 360-character capsule parser and 480-character router caps are separate safeguards; the present valid links are well below both. The review found the privacy boundary clearly stated and the evidence qualifications intact.

Weighted editorial assessment: **71/100 baseline → 87/100 candidate**. The largest gains are a more personal premise, an ending built around the visitor's words, and the clarity of the artifact itself. This is not a prediction of judging results.

Visual comparison (local captures, not third-party testimony):

- Opening, mobile: `artifacts/sprint-baseline/390-opening.png` and `artifacts/sprint-final/390-opening.png`.
- Conversation, desktop: `artifacts/sprint-baseline/1440-conversation.png` and `artifacts/sprint-final/1440-ch-conversation.png`.
- Delivered artifact: `artifacts/sprint-baseline/card-v2.png` and `artifacts/sprint-demo-xgygGU/actual-portrait.png`.
