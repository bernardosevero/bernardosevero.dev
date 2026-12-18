---
name: verifying-changes
description: How to run the checks AGENTS.md requires: local setup, both base paths, Lighthouse, and web vitals. Use before reporting a code, route, style, or content change done, and when filling a PR's web vitals line.
---

# Verifying changes

[AGENTS.md](../../../AGENTS.md#verification-by-change) says which checks a change needs. This skill says how to run them.

## Local verification

Node.js 24:

```sh
npm ci
npx playwright install chromium
npm run check
npm run format:check
npm run lint:css
npm run build
npm test
```

- New checkout: copy `.env.example` to `.env`. Shell and CI values override it.
- Leave the PostHog values empty unless you want analytics from that build.
- Cloudflare credentials are deployment-only, never public variables.

Then run the suite at the legacy base path, in a fresh shell. Rebuild with root defaults before any manual upload of `dist/`:

```powershell
$env:SITE_URL = 'https://bernardosevero.github.io'
$env:BASE_PATH = '/bernardosevero.dev'
npm test
Remove-Item Env:SITE_URL
Remove-Item Env:BASE_PATH
npm run build
```

- Git Bash: `MSYS_NO_PATHCONV=1 BASE_PATH=/bernardosevero.dev npm test`.
- That base path is only a compatibility check. GitHub Pages is unpublished; never redeploy it.
- Crawlers read `robots.txt` only at a host's root, so it has no effect under that base path.

## Web vitals

PostHog's **Web analytics → Web vitals** tab stays green at p90 on every page: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, FCP ≤ 1.8 s (Google's "good" bands).

- **Before merge:** `tests/web-vitals.spec.ts`, part of `npm test`, loads each main route fresh with fonts delayed, scrolls it, and fails above 0.05 CLS. CLS is the vital a static build controls; the rest depend on the visitor's device and network.
- **Lighthouse:** the `lighthouse` job runs `npm run test:lighthouse` on every PR, on the root build without analytics.
  - Median of three mobile runs over the main pages: accessibility, best practices, and SEO ≥ 95; CLS ≤ 0.1.
  - Performance score, LCP, and TBT only warn: a shared runner makes them noisy.
  - Reports are a job artifact. Locally, build first, and set `CHROME_PATH` if Chrome is not found.
- **In the PR:** fill **Web vitals (p90)** with the lab result and production's current p90, or "not checked". Name the sample count: a percentile over a few dozen samples is noise.
- **After deploy:** check the tab again after a day of visits. A page that left green gets fixed before other work.
- **Finding a shift:** open a poor `$web_vitals` event for the page. `posthog.astro` turns on CLS attribution, so the event names the element that moved most (`largestShiftTarget`), when (`largestShiftTime`), and how much (`largestShiftValue`).
- **Common causes here:**
  - A linked stylesheet. `astro.config.mjs` inlines them all: a page's own sheet arriving after the shared one, with a layout measurement between, made Chrome record shifts up to 0.5.
  - A script that changes layout after first paint. Gate it on the `js` class `BaseLayout` sets before paint, as `/posts/` and `/reading/` do.
  - An image without `width` and `height`.
  - A font loaded outside Astro's fonts API.
