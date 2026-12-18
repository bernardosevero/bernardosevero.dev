# Cloudflare Pages deployment

Production: `https://bernardosevero.dev`. GitHub Actions uploads the static build in `dist/` to the Cloudflare Pages project `bernardosevero-dev`. No adapter or server runtime.

## How a release ships

- The **CI and deploy** workflow checks formatting, CSS lint, and types, runs the browser suite at the root and `/bernardosevero.dev` base paths, and runs Lighthouse on the root build.
- Only the root build is uploaded, only from `main`, only after all checks pass. Pull requests and other branches never publish.
- No preview stage: verify locally with [`verifying-changes`](../.agents/skills/verifying-changes/SKILL.md), then merge.
- Dependabot (`.github/dependabot.yml`) opens weekly update PRs for the site, the MCP Worker, and workflow actions. Minor and patch npm updates share one PR per package; action updates share one PR. They run the same CI and merge only after review.
- The Pages project's own Git deployments stay off (**Settings > Builds**: no automatic production deployments, previews **None**).

## Recovery setup

Rebuild only; never duplicate. The Worker also named `bernardosevero-dev` is unrelated.

- [ ] Direct Upload Pages project `bernardosevero-dev`, branch `main`: `npx wrangler@4 pages project create bernardosevero-dev --production-branch=main`.
- [ ] API token with **Account > Cloudflare Pages > Edit**.
- [ ] GitHub Actions secrets `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`.
- [ ] GitHub Actions variables `PUBLIC_POSTHOG_KEY`, `PUBLIC_POSTHOG_HOST` (`https://t.bernardosevero.dev`, the managed proxy; its `CNAME` stays DNS only), `PUBLIC_POSTHOG_UI_HOST` (`https://us.posthog.com`). Production builds fail without the first two.
- [ ] After a deploy, add `bernardosevero.dev` under **Custom domains**, same account. Keep email records.
- [ ] Bulk Redirect list `redirect_www`: `www` and `bernardosevero-dev.pages.dev` (no subdomains) to `https://bernardosevero.dev`, 301, query string and path suffix kept, subpath matching. Plus a proxied `A` record `www` → `192.0.2.1`.

## MCP Worker

The Worker `bernardosevero-mcp` on `mcp.bernardosevero.dev`, separate from Pages ([MCP guide](mcp.md)).

- Every PR runs its type check and tests, and checks the built snapshot against its schema.
- The `deploy-mcp` job deploys it after the site on `main`, only while the `MCP_DEPLOY_ENABLED` variable is `true`. It uses the same public PostHog variables; analytics stay off when either is empty.
- The deploy token also needs **Account > Workers Scripts > Edit**, **Zone > Workers Routes > Edit**, and **Zone > DNS > Edit**. A Pages-only token fails.
- The deploy creates the `mcp` DNS record; no other record may use that name.
- To take the server offline, first set `advertiseMcpServer` to `false` in `src/config/mcp.ts`.
- Still open: publishing `mcp/server.json` to the MCP Registry, with the registry's publisher CLI and the GitHub account that owns `io.github.bernardosevero`.

## Hosting files

- `public/_headers` sets one-year Strict-Transport-Security on every host the project serves.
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
