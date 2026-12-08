# HUMANITY, 2026 — What became possible

**What would you carry into the next century?** Follow six documentary chapters or explore 24 sourced moments from 1 January to 6 December 2026. Choose three, add an optional line of your own, and keep a portrait card and letter to an imagined reader in 2126. The project does not archive or deliver letters.

[Open the documentary](https://smkzz.github.io/humanity-2026/) · [Watch the competition trailer](https://smkzz.github.io/humanity-2026/trailer.html) · [Bring your own year](https://smkzz.github.io/humanity-2026/#/bring) · [Original walkthrough](https://smkzz.github.io/humanity-2026/demo.html)

## Bring your own year

Open **Bring your own year**, download [the illustrative JSON template](public/my-year-template.json), and replace the sample entries with your own. Save it as UTF-8 JSON, choose it in the file picker, and select **Import my year**. Use only data you have the right to share.

| Field | Version 1 format |
| --- | --- |
| `version` | Required: the number `1`. |
| `events` | Required: 3–60 objects, all dated within the same calendar year. |
| `events[].date` | Required: a real date in `YYYY-MM-DD` format, year 1000–9999. |
| `events[].title` | Required: nonblank, single-line text, at most 60 UTF-16 code units. |
| `events[].description` | Required: nonblank, single-line text, at most 240 UTF-16 code units. |
| `events[].sourceUrl` | Optional: an absolute HTTP or HTTPS URL without credentials, at most 512 UTF-16 code units. Omit the field if unused. |

The file limit is 128 KiB (131,072 bytes). Extra fields are rejected. Start with the first, middle (earlier of two when even), and last events, or select **Choose my three** to pick different highlights. The journey presents the three in date order, preserving file order for ties. The PNG summarizes those three moments; the text export includes every event, its description, and any source URL.

Imported events are **user supplied, not independently verified**. The file is read locally and kept only in page memory; leaving the mode or refreshing clears it. Imported years do not have reconstructable share links. Review the downloads for private details before sharing them.

## Setup

Requires Node 24 and npm 11 (see `engines` / `packageManager` in `package.json`).

```
npm ci
npm run dev        # local dev server (Vite)
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ locally
npm run test:e2e   # Playwright suite in installed system Edge (channel msedge)
```

The e2e tests use the system Edge browser (no browser download). By default they run against `http://127.0.0.1:4173` (starting a local `vite preview` automatically). `HUMANITY_BASE_URL` can point at another root-mounted build; the suite separately checks static subpath hosting.

## Architecture notes

- Vite with a relative base (`./`) and hash-based routing (`#/`, `#/journey/<id>`, `#/read`, `#/year`, `#/bring`, `#/capsule`, `#/about`), so the build works from any static subpath, including GitHub Pages project sites.
- After the first load the app makes **no network requests to data APIs** — there is no backend and no live model. It is not, however, an offline-installed PWA: there is no service worker.
- **Share these moments** links encode only the three choices, optional preset hope, and versions. The optional personal sentence is held only on the draft page, is excluded from all links, and appears in the downloaded PNG and text. Review the actual preview before choosing to share a file.
- Optional browser storage holds curated picks and the preset hope. The experience remains usable when storage is unavailable. Personal sentences and imported events are never persisted.

## Edition policy

The coverage cutoff does not change. Current evidence and narration correct the BCI journal and add source context; historical letters are not silently rewritten. The `2026-12-06-v1` and `-v2` recipes use separately frozen inputs, with their original landscape layout. New `2026-12-06-v3` links use the concise letter and 1080 × 1350 portrait layout. The hash schema stays `v=1`; unsupported versions are declined.

## Documentation

- [EVIDENCE.md](EVIDENCE.md) — editorial evidence and source-verification notes
- [CREDITS.md](CREDITS.md) — media, license and production credits
- [SUBMISSION.md](SUBMISSION.md) — submission writeup, model declaration and rules log
- [RELEASE.md](RELEASE.md) — release evidence, artifact links and known testing gaps
- [SPRINT.md](SPRINT.md) — development-window evidence and baseline comparison
- [FINAL.md](FINAL.md) — final trailer comparison, first-visit review and version fixtures
- Repository: https://github.com/Smkzz/humanity-2026

## Deployment

Static hosting of `dist/` only — no server-side component.

**Cloudflare Workers Static Assets** (`wrangler.jsonc` is prepared, assets-only):

```
npm run build && npx wrangler@4.171.1 deploy
```

(for an already-authenticated Cloudflare account; no credentials are stored in this repo.)

**GitHub Pages**: `.github/workflows/pages.yml` builds and deploys on pushes to `main`. In the repository settings choose Settings → Pages → Source: **GitHub Actions**. No secrets or tokens need to be configured.
