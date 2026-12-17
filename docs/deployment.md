# Cloudflare Pages deployment

Production is `https://bernardosevero.dev`: a static Astro build from `dist/`, uploaded to the Cloudflare Pages project `bernardosevero-dev` by GitHub Actions. No adapter or server runtime is needed.

## How a release ships

The **CI and deploy** workflow checks formatting, CSS lint, and types, then runs the browser suite against the root build and the legacy `/bernardosevero.dev` base path, and Lighthouse against the root build. Only the root build is uploaded, and only from `main` after all of them pass. Pull requests and other branches never publish. There is no preview stage: verify locally, then merge.

Dependabot (`.github/dependabot.yml`) opens weekly update PRs for the site, the MCP Worker, and the workflow actions. Minor and patch npm updates share one PR per package, and action updates share one PR. They run the same CI and merge only after review, like any other PR.

The Pages project's own Git deployments must stay off (**Settings > Builds**: no automatic production deployments, previews set to **None**). When both paths were on, an untested build went live first and stayed live when tests failed.

## Recovery setup

The project, domain, and redirects exist; these steps are for rebuilding them. Do not create duplicates. The unrelated Worker also named `bernardosevero-dev` is a separate resource.

1. Create a **Pages** project with **Direct Upload** named `bernardosevero-dev`, production branch `main` (`npx wrangler@4 pages project create bernardosevero-dev --production-branch=main`).
2. Create an API token with **Account > Cloudflare Pages > Edit** on the domain's account.
3. In GitHub **Settings > Secrets and variables > Actions**, add the secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, and the variables `PUBLIC_POSTHOG_KEY`, `PUBLIC_POSTHOG_HOST`, and `PUBLIC_POSTHOG_UI_HOST` (public, since they ship in the HTML; production builds fail without the first two). The host is `https://t.bernardosevero.dev`, PostHog's managed reverse proxy, so ad blockers do not drop events; its `CNAME` record must stay DNS only. The UI host is `https://us.posthog.com`, which the toolbar needs behind a proxy.
4. After a deploy, add `bernardosevero.dev` under the project's **Custom domains**; a DNS record alone is not enough. The zone must be in the same account; keep email records.
5. Redirect `www` with a Bulk Redirect to `https://bernardosevero.dev` (301, preserve query string, subpath matching, preserve path suffix) and a proxied `A` record `www` → `192.0.2.1`. The same `redirect_www` list sends `bernardosevero-dev.pages.dev` to the domain, without subdomains.

## MCP Worker

The MCP server in `mcp/` is the Worker `bernardosevero-mcp` on `mcp.bernardosevero.dev`, separate from the Pages project; see the [MCP guide](mcp.md). Every PR runs its type check and tests, and checks the built snapshot against its schema. The `deploy-mcp` job deploys it after the site on `main`, only while the `MCP_DEPLOY_ENABLED` variable is `true`, with the same public PostHog variables (analytics stay off when either is empty).

The deploy token also needs **Account > Workers Scripts > Edit**, **Zone > Workers Routes > Edit**, and **Zone > DNS > Edit** on the zone; a Pages-only token fails. The deploy creates the `mcp` DNS record, so no other record may use that name.

To take the server offline, set `advertiseMcpServer` to `false` in `src/config/mcp.ts` first, so the site stops pointing at it. Publishing `mcp/server.json` to the MCP Registry is still open; use the registry's publisher CLI with the GitHub account that owns `io.github.bernardosevero`.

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

`public/_headers` sets Strict-Transport-Security for one year on every host the Pages project serves. Browsers already require HTTPS on all of `.dev`, which is HSTS-preloaded, so every subdomain needs HTTPS regardless; the header covers clients without that list.

Removed routes redirect through `public/_redirects` (Pages format). Use exact rules: a `/projects/*` wildcard would also match `/projects/` and loop. Non-root builds ignore both files.

## Web vitals

PostHog's **Web analytics → Web vitals** tab must stay green at p90 for every page: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, FCP ≤ 1.8 s. These are Google's "good" bands, read at PostHog's default p90.

- **Before merge:** `tests/web-vitals.spec.ts` runs in `npm test`. It loads each main route in a fresh browser with fonts delayed, as on a first visit, scrolls it, and fails above 0.05 CLS. Layout shift is the vital a static build controls; the others depend on the visitor's device and network.
- **Lighthouse:** the `lighthouse` job runs `npm run test:lighthouse` on every PR, on the root build without analytics. Over the main pages, the median of three mobile runs must keep accessibility, best practices, and SEO at 95 or above and CLS at 0.1 or below; performance score, LCP, and TBT only warn, since a shared runner makes them noisy. Its reports are a job artifact. Locally, set `CHROME_PATH` if Chrome is not found, and build first.
- **In the PR:** fill the template's **Web vitals (p90)** line with the lab result and production's current p90, or say it was not checked. A percentile on a few dozen samples is noise, so name the sample count.
- **After deploy:** read the tab again once a day of visits has arrived. A page that left green gets a fix before other work.
- **Finding a shift:** open a poor `$web_vitals` event for the page. `posthog.astro` turns on PostHog's web vitals attribution for CLS, so the event names the element that moved most (`largestShiftTarget`), when, and by how much (`largestShiftTime`, `largestShiftValue`).
- **Common causes here:** a linked stylesheet (`astro.config.mjs` inlines them all: when a page's own sheet came after the shared one, anything that measured layout in between made Chrome record a shift of up to 0.5), a script that changes layout after the first paint (gate it on the `js` class `BaseLayout` sets before paint, as `/posts/` and `/reading/` do), an image without `width` and `height`, or a font loaded outside Astro's fonts API.

## Rollback and ownership

Bernardo owns the domain, DNS zone, Pages project, and repository; keep the domain's renewal current in Cloudflare Registrar.

To roll back, open the Pages project's **Deployments** tab and restore a known-good production deployment; the domain and DNS stay unchanged. Then revert the faulty change on `main`, or the next push publishes it again. Never disable required checks.

To move hosting, verify the replacement first, then move the domain binding, DNS, HTTPS, and Astro origin and base together, repointing DNS before removing the Pages binding. Never cancel the domain registration.

## References

- [Direct Upload with continuous integration](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)
- [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Redirecting www to the apex domain](https://developers.cloudflare.com/pages/how-to/www-redirect/)
- [Astro on Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/)
