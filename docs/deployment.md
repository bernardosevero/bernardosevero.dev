# Cloudflare Pages deployment

Production is `https://bernardosevero.dev`: a static Astro build from `dist/`, uploaded to the Cloudflare Pages project `bernardosevero-dev` by GitHub Actions. No adapter or server runtime is needed.

## How a release ships

The **CI and deploy** workflow checks formatting, CSS lint, and types, then runs the browser suite against the root build and the legacy `/bernardosevero.dev` base path, and Lighthouse against the root build. Only the root build is uploaded, and only from `main` after all of them pass. Pull requests and other branches never publish. There is no preview stage: verify locally with the [`verifying-changes` skill](../.agents/skills/verifying-changes/SKILL.md), then merge.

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

## Hosting files

`public/_headers` sets Strict-Transport-Security for one year on every host the Pages project serves. Browsers already require HTTPS on all of `.dev`, which is HSTS-preloaded, so every subdomain needs HTTPS regardless; the header covers clients without that list.

Removed routes redirect through `public/_redirects` (Pages format). Use exact rules: a `/projects/*` wildcard would also match `/projects/` and loop. Non-root builds ignore both files.

## Rollback and ownership

Bernardo owns the domain, DNS zone, Pages project, and repository; keep the domain's renewal current in Cloudflare Registrar.

To roll back, open the Pages project's **Deployments** tab and restore a known-good production deployment; the domain and DNS stay unchanged. Then revert the faulty change on `main`, or the next push publishes it again. Never disable required checks.

To move hosting, verify the replacement first, then move the domain binding, DNS, HTTPS, and Astro origin and base together, repointing DNS before removing the Pages binding. Never cancel the domain registration.

## References

- [Direct Upload with continuous integration](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)
- [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Redirecting www to the apex domain](https://developers.cloudflare.com/pages/how-to/www-redirect/)
- [Astro on Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/)
