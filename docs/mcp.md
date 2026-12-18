# MCP server

Read before changing the public snapshot (`src/pages/api/v1/`), its serializer, or anything in `mcp/`. Scope history is in [issue 47](https://github.com/bernardosevero/bernardosevero.dev/issues/47).

## Shape

The site emits one static snapshot of its public content. A stateless Cloudflare Worker at `https://mcp.bernardosevero.dev/mcp` fetches it, caches it, and answers read-only tool calls from it. The Worker is a separate deploy, gated by the `MCP_DEPLOY_ENABLED` repository variable (see [Deployment](deployment.md#mcp-worker)); the site keeps no server runtime.

| Piece | Location | Owns |
| --- | --- | --- |
| Snapshot | `src/pages/api/v1/content.json.ts`, `index.json.ts` | The public data contract |
| Serializer | `src/utils/public-snapshot.ts` (pure), `public-snapshot-source.ts` (reads collections) | Content entries to public DTOs |
| Worker | `mcp/` (own package, lockfile, and Vitest) | Transport, tools, cache, analytics |

In `mcp/src/`, each tool in `tools/` is a pure `run(snapshot, input)`; `tools/define.ts` adds the shared annotations, schemas, and errors; `snapshot-schema.ts` is the zod contract and the source of output schemas. Tools receive `loadSnapshot` as a dependency, so tests never touch the network.

```sh
cd mcp
npm ci
npm run check                                        # TypeScript
npm test                                             # Vitest inside the Workers runtime
npm run check:snapshot -- ../dist/api/v1/content.json # after `npm run build` at the root
npm run dev                                          # wrangler dev at http://localhost:8787/mcp
```

## Invariants

`[test]` means a test fails when the rule breaks; `[review]` means only a reviewer catches it.

1. **Read-only.** Every tool has `readOnlyHint: true` and an output schema. The Worker holds no secrets and mutates nothing. `[test]`
2. **Allowlist serialization.** The serializer names every field and never spreads an entry, so a new schema field stays private until added on purpose. `[review]`
3. **Private fields stay out:** drafts, `notionId`, `notionLastEditedAt`, `coverProvenance`, `coverOverride`, strength `level`, and any email address. `[test]`
4. **One data source.** The Worker fetches the fixed snapshot URL only and never builds a URL from tool input. `[review]`
5. **Validated boundaries.** Inputs use zod (the slug pattern `^[a-z0-9]+(?:-[a-z0-9]+)*$` for IDs, enums for closed sets), and the fetched snapshot is validated before use. `[test]`
6. **Honest failures.** An unknown ID returns an error naming the valid choices or the listing tool. A failed fetch serves the last cached copy or asks the client to retry; never partial data or an empty success. `[test]`
7. **Traceable facts.** Every value comes from a published entry and carries its canonical site URL. The Worker adds no prose beyond tool descriptions and server instructions. `[review]`
8. **Basic analytics only.** PostHog events carry tool name, validated parameters, timing, and error state, never agent intent, conversation IDs, or responses. `[test]`
9. **Additive contract.** `/api/v1/` only gains fields; removing or renaming one is `/api/v2/`. `[review]`

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `get_profile` | none | Profile, experience, education, skills, and public links |
| `get_projects` | none | Title, summary, and verified links per project |
| `list_posts` | `topic?` | Post metadata, newest first, and every topic in use |
| `get_post` | `slug` | One post in full, as Markdown |
| `get_reading_list` | `status?` | Books with rating and a review URL where one exists |
| `get_book_review` | `id` | One review in full, in its original language |

Projects expose only what the Projects page renders, so there is no technology filter. Adding, renaming, or removing a tool needs the owner's direction; follow the [implementing-mcp-tools skill](../.agents/skills/implementing-mcp-tools/SKILL.md).

## Discovery

- A browser opening the endpoint (a `GET` accepting `text/html`) gets a small page from `mcp/src/docs-page.ts` linking to the site guide. A test keeps its tool list equal to the registered tools.
- The site's `/mcp/` guide shows no sample answers: an answer appears there only if it is a real response from the live server. Client setups live in `src/config/mcp-clients.ts`, alphabetical with the generic fallback last; check a client's own documentation before changing its command. The guide's tool list, `src/config/mcp-tools.json`, is a copy because the site cannot import Worker modules; `mcp/test/site-tools.test.ts` fails when it drifts.
- `advertiseMcpServer` in `src/config/mcp.ts` switches the CV ribbon, the CV's Ask AI link, the Home choice, and the sitemap entry together. Set it to `false` if the Worker goes offline; `/mcp/` then shows only an offline notice. The `SiteNavigation` MCP item ignores the switch, so it keeps linking to that notice.
- `mcp/server.json` is the unpublished MCP Registry entry (`io.github.bernardosevero`); a test keeps its `version` equal to `serverVersion` in `mcp/src/server.ts`.

## Platform facts

These were proven in the local Workers runtime by the Vitest suite.

- **Stateless transport.** `createMcpHandler` from `agents/mcp/server` builds a fresh SDK v2 `McpServer` per request, with no Durable Object. Requests without a session answer as a server-sent event stream. [Cloudflare reference](https://developers.cloudflare.com/agents/api-reference/mcp-handler-api/)
- **PostHog.** `instrument()` from `@posthog/mcp` works on the per-request server despite the vendor docs. Context, conversation ID, model, and exception capture are switched off; `$mcp_response` has no switch, so `beforeSend` deletes it. Events flush after the response, inside `ctx.waitUntil`. Each call is a `$mcp_tool_call` event with `$mcp_tool_name`, `$mcp_is_error`, and `$mcp_duration_ms`. The Worker shares the site's `PUBLIC_POSTHOG_HOST`, the managed reverse proxy, which forwards server SDK traffic too; ad blockers never touch it, so a direct host would also work. Read the numbers in PostHog's **MCP analytics**, or query `$mcp_tool_call` events; they take a few minutes to arrive. [PostHog reference](https://posthog.com/docs/mcp-analytics/installation/typescript)
- **Edge cache.** The Cache API keeps the snapshot for seven days and treats it as fresh for five minutes, then as a fallback. It needs the custom domain; it does nothing on `workers.dev`.
- **Rate limiting.** The `ratelimits` binding in `wrangler.jsonc` allows about 60 requests per minute per caller address, counted per Cloudflare location. [Cloudflare reference](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- **Tests.** `@cloudflare/vitest-plugin` runs inside the Workers runtime; `vi.stubGlobal('fetch', …)` replaces outbound fetch, and `SELF.fetch` exercises the whole Worker.

## Verification

Cumulative with the table in [AGENTS.md](../AGENTS.md).

| Change | Required verification |
| --- | --- |
| Snapshot or serializer | Site checks at both base paths, plus the drift check: the built `dist/api/v1/content.json` passes the Worker's snapshot schema. |
| Worker code | In `mcp/`: typecheck and Vitest, including the unknown-ID and failed-fetch cases for any tool touched. |
| Tool surface or analytics | The above, plus a manual call from one real client, reported as manual. |
