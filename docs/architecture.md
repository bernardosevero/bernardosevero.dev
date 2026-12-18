# Architecture overview

A statically generated Astro portfolio. Content collections give typed editorial data at build time, Astro components render semantic HTML, vanilla CSS carries the visual language, and small browser scripts enhance pages that already work without them.

| Area | Location | Why |
| --- | --- | --- |
| Routes | `src/pages/` | File-based routing, static output |
| Document shell | `src/layouts/BaseLayout.astro` | Metadata, fonts, skip link, navigation, footer |
| Components | `src/components/` | Frames, ornaments, navigation, tiles, and ratings reused across routes |
| Content | `src/content/`, validated by `src/content.config.ts` | Editable Markdown and the JSON book catalog; malformed entries fail the build |
| Styles | `src/styles/` (`tokens.css`, `global.css`, route sheets) | See the [`designing-ui` skill](../.agents/skills/designing-ui/SKILL.md) |
| Scripts | `scripts/` | Content scaffolding and normalized imports |
| MCP server | `mcp/`, `src/pages/api/v1/`, `src/config/mcp.ts` | Read-only Worker over a static snapshot; see the [MCP guide](mcp.md) |
| Tests | `tests/` | Interaction, accessibility, overflow, assets, and web vitals |

Content flows one way: an editor changes an entry, the schema validates it, a route reads the collection at build time, and Astro emits static HTML that needs no content API in the browser. `src/utils/content.ts` drops drafts in every environment, and `src/utils/paths.ts` normalizes the base path. [Deployment](deployment.md) covers how a build ships.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Village scene, RPG dialogue, and notice board |
| `/about/` | CV page with download |
| `/posts/`, `/posts/[slug]/` | Blog index with topic filters, and articles |
| `/projects/` | Project list linking straight to apps, courses, and repositories; there are no project detail pages |
| `/reading/`, `/reading/[slug]/` | Reading Codex, and a review page for each visible book with a nonempty review |
| `/mcp/` | Guide to the MCP server, in the navigation and linked from Home and the CV |
| `/system/` | Live inventory of production tokens, components, and states |
| `/api/v1/content.json`, `/api/v1/index.json` | Public snapshot the MCP Worker reads |
| `/404.html` | Served by Pages for every unknown path, with a 404 status and `noindex` |
| `/robots.txt`, `/sitemap.xml` | Crawl rules and the list of indexable pages |

`src/pages/sitemap.xml.ts` lists the navigation sections (the MCP guide only while `advertiseMcpServer` is on), the design system, published posts, and review pages; a new public route outside those needs adding there. Pages describe themselves to search engines through `BaseLayout`: `article` dates for posts, `structuredData` JSON-LD that repeats only visible facts (`src/utils/structured-data.ts`), and `noindex` for pages kept out of results.

Expose a route as finished only when its content, responsive layout, keyboard behavior, metadata, and tests are ready; otherwise show an honest unavailable state.

## References

- [Astro styling](https://docs.astro.build/en/guides/styling/) and [content collections](https://docs.astro.build/en/guides/content-collections/)
- [Bruno Paulino's design system](https://bpaulino.com/system/), the public reference for `/system/`
