# HUMANITY, 2026 — What became possible

An interactive documentary edition: selected moments of discovery, resilience and shared life from 1 January–6 December 2026, each carried by dated, checkable sources. Follow six chapters, browse an atlas of 24 dated moments, and carry three moments forward as a letter to 2126 — exportable as text, a PNG card, or a reproducible versioned link.

[Open the documentary](https://smkzz.github.io/humanity-2026/) · [Watch the 91-second walkthrough](https://smkzz.github.io/humanity-2026/demo.html)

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

- Vite with a relative base (`./`) and hash-based routing (`#/`, `#/journey/<id>`, `#/read`, `#/year`, `#/capsule`, `#/about`), so the build works from any static subpath, including GitHub Pages project sites.
- After the first load the app makes **no network requests to data APIs** — there is no backend and no live model. It is not, however, an offline-installed PWA: there is no service worker.
- Shared capsule links encode only the selected moment IDs, an optional hope, and format/edition versions. The letter is composed locally in the browser from the frozen edition; the same link reproduces the same letter on any host.
- Optional browser local storage holds your draft picks and hope. Everything works identically if storage is unavailable.

## Edition policy

The edition `2026-12-06-v1` is immutable: source URLs and the factual letter text do not change within a version. Corrections are published as a new versioned edition, never by silently editing a frozen one. Capsule links carry the edition version they were made with; links for other versions are explicitly declined rather than silently reinterpreted.

## Documentation

- [EVIDENCE.md](EVIDENCE.md) — editorial evidence and source-verification notes
- [CREDITS.md](CREDITS.md) — media, license and production credits
- [SUBMISSION.md](SUBMISSION.md) — submission writeup, model declaration and rules log
- [RELEASE.md](RELEASE.md) — release evidence, artifact links and known testing gaps
- Repository: https://github.com/Smkzz/humanity-2026

## Deployment

Static hosting of `dist/` only — no server-side component.

**Cloudflare Workers Static Assets** (`wrangler.jsonc` is prepared, assets-only):

```
npm run build && npx wrangler@4.171.1 deploy
```

(for an already-authenticated Cloudflare account; no credentials are stored in this repo.)

**GitHub Pages**: `.github/workflows/pages.yml` builds and deploys on pushes to `main`. In the repository settings choose Settings → Pages → Source: **GitHub Actions**. No secrets or tokens need to be configured.
