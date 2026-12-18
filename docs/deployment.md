# Cloudflare Pages deployment

Production: `https://bernardosevero.dev`. GitHub Actions uploads the static build in `dist/` to the Cloudflare Pages project `bernardosevero-dev`. No adapter or server runtime.

## How a release ships

- The **CI and deploy** workflow checks formatting, CSS lint, and types, runs the browser suite at the root and `/bernardosevero.dev` base paths, and runs Lighthouse on the root build.
- Only the root build is uploaded, only from `main`, only after all checks pass. Pull requests and other branches never publish.
- No preview stage: verify locally with [`verifying-changes`](../.agents/skills/verifying-changes/SKILL.md), then merge.
- Dependabot (`.github/dependabot.yml`) opens weekly update PRs for the site, the MCP Worker, and workflow actions. Minor and patch npm updates share one PR per package; action updates share one PR. They run the same CI and merge only after review.
- The Pages project's own Git deployments stay off (**Settings > Builds**: no automatic production deployments, previews **None**). When both paths were on, an untested build went live first and stayed live when tests failed.

## Recovery setup

The project, domain, and redirects exist. These steps rebuild them; never create duplicates. The unrelated Worker also named `bernardosevero-dev` is a separate resource.

1. Create a **Direct Upload** Pages project `bernardosevero-dev`, production branch `main`: `npx wrangler@4 pages project create bernardosevero-dev --production-branch=main`.
2. Create an API token with **Account > Cloudflare Pages > Edit** on the domain's account.
3. In GitHub **Settings > Secrets and variables > Actions**:
   - Secrets: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`.
   - Variables (public, they ship in the HTML): `PUBLIC_POSTHOG_KEY`, `PUBLIC_POSTHOG_HOST`, `PUBLIC_POSTHOG_UI_HOST`. Production builds fail without the first two.
   - Host: `https://t.bernardosevero.dev`, PostHog's managed reverse proxy, so ad blockers keep events. Its `CNAME` record stays DNS only.
   - UI host: `https://us.posthog.com`; the toolbar needs it behind a proxy.
4. After a deploy, add `bernardosevero.dev` under **Custom domains**; a DNS record alone is not enough. The zone must be in the same account. Keep email records.
5. Redirect `www`: a Bulk Redirect to `https://bernardosevero.dev` (301, preserve query string, subpath matching, preserve path suffix) and a proxied `A` record `www` → `192.0.2.1`. The same `redirect_www` list sends `bernardosevero-dev.pages.dev` to the domain, without subdomains.

## MCP Worker

The Worker `bernardosevero-mcp` on `mcp.bernardosevero.dev`, separate from Pages ([MCP guide](mcp.md)).

- Every PR runs its type check and tests, and checks the built snapshot against its schema.
- The `deploy-mcp` job deploys it after the site on `main`, only while the `MCP_DEPLOY_ENABLED` variable is `true`. It uses the same public PostHog variables; analytics stay off when either is empty.
- The deploy token also needs **Account > Workers Scripts > Edit**, **Zone > Workers Routes > Edit**, and **Zone > DNS > Edit**. A Pages-only token fails.
- The deploy creates the `mcp` DNS record; no other record may use that name.
- To take the server offline, first set `advertiseMcpServer` to `false` in `src/config/mcp.ts`.
- Still open: publishing `mcp/server.json` to the MCP Registry, with the registry's publisher CLI and the GitHub account that owns `io.github.bernardosevero`.

## Hosting files

- `public/_headers` sets one-year Strict-Transport-Security on every host the project serves. `.dev` is HSTS-preloaded, so browsers already require HTTPS; the header covers clients without that list.
- `public/_redirects` (Pages format) redirects removed routes. Use exact rules: a `/projects/*` wildcard also matches `/projects/` and loops.
- Non-root builds ignore both files.

## Rollback and ownership

- Bernardo owns the domain, DNS zone, Pages project, and repository. Keep the domain renewed in Cloudflare Registrar; never cancel the registration.
- **Roll back:** in the Pages **Deployments** tab, restore a known-good production deployment; domain and DNS stay unchanged. Then revert the change on `main`, or the next push republishes it. Never disable required checks.
- **Move hosting:** verify the replacement first. Move the domain binding, DNS, HTTPS, and Astro origin and base together, repointing DNS before removing the Pages binding.

## References

- [Direct Upload with continuous integration](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)
- [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Redirecting www to the apex domain](https://developers.cloudflare.com/pages/how-to/www-redirect/)
- [Astro on Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/)
