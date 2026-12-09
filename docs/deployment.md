# Cloudflare Pages deployment

The production target is `https://bernardosevero.dev`, served as a static Astro build from `dist/`. No Cloudflare adapter or server runtime is required.

## One-time setup

The `bernardosevero-dev` Pages project was created and its first production build uploaded on 2026-09-20. The site is available at `https://bernardosevero-dev.pages.dev`. The custom domain `bernardosevero.dev` is active with HTTPS and an apex CNAME pointing to that hostname. The existing Worker with the same name is a separate resource and was left unchanged. Project creation instructions below are retained for recovery; do not create a duplicate.

The first deployment was a manual upload of the locally verified build. Automatic deployment through GitHub Actions is now configured: run `35517125656`, attempt 2, passed both build/test jobs and deployed successfully on 2026-09-20. GitHub Actions runs CI and uploads to Cloudflare; GitHub Pages is not a hosting target.

Live checks confirmed HTTP 200 for Home, Projects, Posts, Reading, and the main images on the Pages hostname. On 2026-09-20, the custom domain returned HTTP 200 through normal DNS resolution with valid HTTPS. Both HTTP and HTTPS requests to `www.bernardosevero.dev/reading/?redirect_check=1` returned HTTP 301 with `Location: https://bernardosevero.dev/reading/?redirect_check=1`, confirming that the redirect preserves paths and query strings.

1. Open Cloudflare **Workers & Pages**, create a **Pages** project using **Direct Upload**, and name it `bernardosevero-dev`. Use `main` as its production branch. If the dashboard requires an initial upload, upload the verified `dist/` folder after running the checks below. Alternatively, create the empty project with `npx wrangler@4 pages project create bernardosevero-dev --production-branch=main` after `npx wrangler@4 login`.
2. Create a Cloudflare API token with **Account > Cloudflare Pages > Edit**, restricted to the account containing the domain. This token does not need DNS-edit permissions.
3. In the GitHub repository, open **Settings > Secrets and variables > Actions** and add these repository secrets:
   - `CLOUDFLARE_ACCOUNT_ID`: the account ID from the Cloudflare dashboard.
   - `CLOUDFLARE_API_TOKEN`: the token from step 2. Never put it in source files or chat.

   On the **Variables** tab, add `PUBLIC_POSTHOG_KEY` and `PUBLIC_POSTHOG_HOST`. They ship in the page HTML, so they are variables, not secrets. Production runs fail before building when either is missing.
4. When authorized to publish, commit and push the deployment changes to `main`. The **Deploy to Cloudflare Pages** workflow checks formatting, CSS lint, and types and runs the browser suite against both the root deployment and the legacy GitHub Pages base path. Playwright runs the production build before each suite. Only the verified root build is uploaded, and deployment waits for both test jobs to pass. Pull requests and manual runs on other branches cannot publish production.
5. After the first successful deployment, open the Pages project, select **Custom domains > Set up a custom domain**, and enter `bernardosevero.dev`. Let Cloudflare configure the required DNS record and wait for the domain and certificate to become active. Add the domain through Pages; creating a DNS record alone is insufficient.
6. Configure a Cloudflare Bulk Redirect from `www.bernardosevero.dev` to `https://bernardosevero.dev` with status **301**, **Preserve query string**, **Subpath matching**, and **Preserve path suffix** enabled. Enable a rule using that list and create a proxied **A** record named `www` pointing to the redirect-only placeholder `192.0.2.1`. Verify HTTP and HTTPS redirects, navigation, images, and a direct visit to `/reading/`.

The domain must be an active zone in the same Cloudflare account. It was confirmed active during setup on 2026-09-20. If existing website records conflict, review them before replacing them; preserve email-related records.

GitHub Actions is the only deployment path, so every production release depends on the browser tests. There is no preview stage: verify locally, then push to `main`.

The Pages project has a GitHub connection, but its automatic deployments must stay off. In **Settings > Builds**, disable automatic production branch deployments and set preview deployments to **None**. Both were disabled on 2026-09-25. When both paths were active, each push published an untested Cloudflare build first. That build stayed live when tests failed, and the later Actions upload replaced it without analytics.

## MCP Worker

The read-only MCP server in `mcp/` is a separate Cloudflare Worker named `bernardosevero-mcp`, served from the custom domain `mcp.bernardosevero.dev`. It is not the unrelated `bernardosevero-dev` Worker, and it does not change the Pages project. See the [MCP guide](mcp.md).

Every pull request runs the Worker's type check and tests in the `mcp` job, and the `build` job checks the freshly built snapshot against the Worker's schema. The `deploy-mcp` job runs `wrangler deploy` after the site deploy on `main`, and only while the `MCP_DEPLOY_ENABLED` repository variable is `true`.

Before setting that variable:

1. Give the `CLOUDFLARE_API_TOKEN` token **Account > Workers Scripts > Edit** and, for the custom domain, **Zone > Workers Routes > Edit** and **Zone > DNS > Edit** on the `bernardosevero.dev` zone. A Pages-only token fails the deploy.
2. Confirm no existing DNS record uses the `mcp` name; the deploy creates it.
3. Set `MCP_DEPLOY_ENABLED` to `true` under **Settings > Secrets and variables > Actions > Variables**.

After the first successful deploy:

1. Open `https://mcp.bernardosevero.dev/mcp` in a browser and confirm the docs page loads, then call `get_profile` from one MCP client.
2. Set `advertiseMcpServer` to `true` in `src/config/mcp.ts` so the CV page shows the connect block.
3. Publish `mcp/server.json` to the MCP Registry with the registry's publisher CLI, signed in with the GitHub account that owns the `io.github.bernardosevero` namespace.

The Worker reads the public `PUBLIC_POSTHOG_KEY` and `PUBLIC_POSTHOG_HOST` repository variables at deploy time. Analytics stay off when either is empty. The first deploy has not happened yet; the permission list above comes from Cloudflare's documentation and is unverified.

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

Defaults use the custom domain and `/` base.

Copy `.env.example` to `.env` when setting up a new checkout. Astro loads `SITE_URL` and `BASE_PATH` from this file; shell and CI values take precedence. Leave the PostHog values empty unless you want analytics from that build. The Cloudflare account ID and API token are deployment-only values, never public browser variables. The local `.env` is ignored by Git and does not configure GitHub Actions secrets automatically.

### Removed-route redirects

Removed routes are redirected through `public/_redirects` (Cloudflare Pages format), which ships in `dist/`. It currently sends `/projects/dsa-learning/` and `/projects/full-stack-courses-alura/` to `/projects/` with a 301. Use exact rules only: a `/projects/*` wildcard would also match `/projects/` and loop. Non-root base-path builds (GitHub Pages compatibility) do not use this file.

### Non-root compatibility

To verify compatibility with the former GitHub Pages location in PowerShell (run in a fresh shell without existing `SITE_URL`/`BASE_PATH` overrides):

```powershell
$env:SITE_URL = 'https://bernardosevero.github.io'
$env:BASE_PATH = '/bernardosevero.dev'
npm test
Remove-Item Env:SITE_URL
Remove-Item Env:BASE_PATH
npm run build
```

Always rebuild with the root defaults before manually uploading `dist/` to Cloudflare. Upload the generated `dist/` contents, not the repository.

The workflow publishes only to Cloudflare Pages. The `github-compatibility` matrix entry checks non-root base paths and never deploys. Historical GitHub Pages workflow runs are retained as history, not an active deployment pipeline.

On 2026-09-20, repository Settings > Pages confirmed **GitHub Pages unpublished**. A subsequent check of `https://bernardosevero.github.io/bernardosevero.dev/` returned HTTP 404, confirming removal of the former hosted copy. This URL does not redirect to the custom domain. Do not rerun historical GitHub Pages deployment workflows.

## Web vitals

PostHog's **Web analytics → Web vitals** tab must stay green at p90 for every page: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, FCP ≤ 1.8 s. These are Google's "good" bands, read at PostHog's default p90.

- **Before merge:** `tests/web-vitals.spec.ts` runs in `npm test`. It loads each main route in a fresh browser with fonts delayed, as on a first visit, scrolls it, and fails above 0.05 CLS. Layout shift is the vital a static build controls; the others depend on the visitor's device and network.
- **In the PR:** fill the template's **Web vitals (p90)** line with the lab result and production's current p90, or say it was not checked. A percentile on a few dozen samples is noise, so name the sample count.
- **After deploy:** read the tab again once a day of visits has arrived. A page that left green gets a fix before other work.
- **Common causes here:** a script that changes layout after the first paint (gate it on the `js` class `BaseLayout` sets before paint, as `/posts/` and `/reading/` do), an image without `width` and `height`, or a font loaded outside Astro's fonts API.

## Rollback and ownership

Bernardo owns the Cloudflare domain, DNS zone, Pages project, and GitHub repository. Keep domain renewal and payment details current in Cloudflare Registrar; changing hosting does not cancel or replace the domain registration.

For a broken production release, open the Pages project's **Deployments** tab and roll back to a known-good production deployment. This keeps the custom-domain binding and DNS unchanged. Revert the faulty source change separately before the next push to `main`, otherwise CI will publish it again. Keep required checks enabled.

If moving hosting in the future, prepare and verify the replacement first, then coordinate its domain binding, DNS, HTTPS, and matching Astro origin/base. Safely repoint DNS before removing the old Pages domain binding. Do not cancel the domain registration as part of rollback.

## Official references

- [Direct Upload with continuous integration](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)
- [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Redirecting www to the apex domain](https://developers.cloudflare.com/pages/how-to/www-redirect/)
- [Astro on Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/)
