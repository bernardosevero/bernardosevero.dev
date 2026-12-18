---
name: verifying-changes
description: How to run the checks AGENTS.md requires: local setup, both base paths, Lighthouse, and web vitals. Use before reporting a code, route, style, or content change done, and when filling a PR's web vitals line.
---

# Verifying changes

[AGENTS.md](../../../AGENTS.md#verification-by-change) says which checks a change needs; this skill says how to run them.

## Local verification

Use Node.js 24:

```sh
npm ci
npx playwright install chromium
npm run check
npm run format:check
npm run lint:css
npm run build
npm test
```

Copy `.env.example` to `.env` for a new checkout; shell and CI values override it. Leave the PostHog values empty unless you want analytics from that build. Cloudflare credentials are deployment-only and never public variables.

Run the suite at the legacy base path too, in a fresh shell, then rebuild with root defaults before any manual upload of `dist/`:

```powershell
$env:SITE_URL = 'https://bernardosevero.github.io'
$env:BASE_PATH = '/bernardosevero.dev'
npm test
Remove-Item Env:SITE_URL
Remove-Item Env:BASE_PATH
npm run build
```

In Git Bash: `MSYS_NO_PATHCONV=1 BASE_PATH=/bernardosevero.dev npm test`. That base path is only a compatibility check; GitHub Pages is unpublished and must not be redeployed. Crawlers read `robots.txt` only at a host's root, so under that base path it has no effect.

## Web vitals

PostHog's **Web analytics → Web vitals** tab must stay green at p90 for every page: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, FCP ≤ 1.8 s. These are Google's "good" bands, read at PostHog's default p90.

- **Before merge:** `tests/web-vitals.spec.ts` runs in `npm test`. It loads each main route in a fresh browser with fonts delayed, as on a first visit, scrolls it, and fails above 0.05 CLS. Layout shift is the vital a static build controls; the others depend on the visitor's device and network.
- **Lighthouse:** the `lighthouse` job runs `npm run test:lighthouse` on every PR, on the root build without analytics. Over the main pages, the median of three mobile runs must keep accessibility, best practices, and SEO at 95 or above and CLS at 0.1 or below; performance score, LCP, and TBT only warn, since a shared runner makes them noisy. Its reports are a job artifact. Locally, set `CHROME_PATH` if Chrome is not found, and build first.
- **In the PR:** fill the template's **Web vitals (p90)** line with the lab result and production's current p90, or say it was not checked. A percentile on a few dozen samples is noise, so name the sample count.
- **After deploy:** read the tab again once a day of visits has arrived. A page that left green gets a fix before other work.
- **Finding a shift:** open a poor `$web_vitals` event for the page. `posthog.astro` turns on PostHog's web vitals attribution for CLS, so the event names the element that moved most (`largestShiftTarget`), when, and by how much (`largestShiftTime`, `largestShiftValue`).
- **Common causes here:** a linked stylesheet (`astro.config.mjs` inlines them all: when a page's own sheet came after the shared one, anything that measured layout in between made Chrome record a shift of up to 0.5), a script that changes layout after the first paint (gate it on the `js` class `BaseLayout` sets before paint, as `/posts/` and `/reading/` do), an image without `width` and `height`, or a font loaded outside Astro's fonts API.
