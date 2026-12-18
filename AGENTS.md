# Project operating guide

Bernardo Severo's static portfolio, in a cozy medieval RPG style. Visitors must quickly see his work, judgment, technologies, and how to reach him. Professional evidence and semantic HTML come first. [PRODUCT.md](PRODUCT.md) says who it is for.

## Commands

Use Node.js 24 and npm with the committed lockfile.

```sh
npm ci
npm run dev
npm run check
npm run format:check
npm run lint:css
npm run build
npx playwright install chromium # first browser-test setup
npm test                        # builds, then runs Chromium tests
npm test -- tests/design-consistency.spec.ts # focused iteration only
npm run test:lighthouse         # after a build: Lighthouse budgets (CI runs it too)
```

The MCP Worker in `mcp/` is a separate package; its commands are in the [MCP guide](docs/mcp.md).

## Read before changing

| Area | Guide |
| --- | --- |
| Routes, layouts, architecture | [Architecture](docs/architecture.md) |
| Code and scripts | [Code review](docs/code-review.md) |
| Builds, CI, deployment, hosting | [Deployment](docs/deployment.md) |
| MCP server or the `/api/v1/` snapshot | [MCP server](docs/mcp.md) |

## Skills

Each row fires on what a change contains, when writing or reviewing it. Invoke the matching skill **first**. Sources in `.agents/skills/`, pointers in `.claude/skills/`.

| Trigger | Skill |
| --- | --- |
| Any change a visitor can see: styles, components, layouts, route markup, motion, `/system/` | [`designing-ui`](.agents/skills/designing-ui/SKILL.md) |
| Adding or editing anything in `src/content/` | [`editing-content`](.agents/skills/editing-content/SKILL.md) |
| Content, routes, head metadata, headings, images, crawl files, or structured data | [`working-with-seo`](.agents/skills/working-with-seo/SKILL.md) |
| Changing what a test asserts or sets up, or fixing a bug | [`writing-tests`](.agents/skills/writing-tests/SKILL.md) |
| Running the checks below before reporting done | [`verifying-changes`](.agents/skills/verifying-changes/SKILL.md) |
| Adding or changing an MCP tool, or the snapshot it reads | [`implementing-mcp-tools`](.agents/skills/implementing-mcp-tools/SKILL.md) |
| Scaffolding a project entry | [`add-project`](.agents/skills/add-project/SKILL.md) |
| Importing books from Notion | [`sync-notion-books`](.agents/skills/sync-notion-books/SKILL.md) |
| Writing a pull request title or body | [`writing-pr-descriptions`](.agents/skills/writing-pr-descriptions/SKILL.md) |
| Editing AGENTS.md, `docs/`, or any skill or rule file | [`editing-agents-md`](.agents/skills/editing-agents-md/SKILL.md) |

## Product and content

- English everywhere: code, comments, docs, commits, frontmatter, UI (`lang="en"`). Precise and warm; no inflated claims, few RPG jokes.
- Never invent employers, responsibilities, metrics, testimonials, dates, ratings, or outcomes. Keep supplied facts and names, drop confidential details, publish only verified content.
- Editorial prose lives in `src/content/`; behavior and configuration live in code.
- Core reading and navigation work without JavaScript.
- Every public page has metadata, canonical and social URLs, and a logical heading outline. Unfinished routes stay honestly unavailable.

## Implementation contracts

- Astro, strict TypeScript, static output, vanilla CSS. Prefer `.astro` components and small local scripts.
- A framework, Tailwind, Sass, CSS-in-JS, or component library needs the owner's direction.
- No server runtime. The only server code is the read-only MCP Worker in `mcp/`, deployed separately.
- Routes in `src/pages/`, shells in `src/layouts/`, components in `src/components/`, assets in `public/` or `src/assets/`, guides in `docs/`.
- Build internal paths from `import.meta.env.BASE_URL`, so `/` and `/bernardosevero.dev/` both work.
- Changing a test contract on purpose needs the owner's direction and matching docs.

## Code review rules

All new or modified code, generated code, scripts, and tests included. [Examples](docs/code-review.md).

- No nested ternaries. Use `if`, `switch`, a lookup object, or a `Map`.
- One responsibility per function, meaningful names, existing helpers before new abstractions.
- Comments only for reasons the code and docs do not give.
- Narrow types; validate boundaries. No `any`, unchecked or non-null assertions, or suppression comments.
- Handle missing DOM nodes and empty collections on purpose.
- Surface actionable failures. Never swallow exceptions or promises.
- Refactors keep valid zero values, keyboard defaults, focus, and boundary behavior.
- Every bug fix ships with a reproducing test ([`writing-tests`](.agents/skills/writing-tests/SKILL.md)).
- Inspect the full diff before finishing. Never weaken a check to pass.

## Verification by change

Cumulative; apply every matching row.

| Change | Required verification |
| --- | --- |
| Documentation only | Check links, commands, and consistency. Markdown is excluded from Prettier. |
| Code or configuration | `npm run check`, `npm run format:check`, `npm run lint:css`, `npm run build`. |
| Editorial content | Check and build; review facts, links, headings, draft visibility, and the affected pages at phone and desktop widths. |
| Routes, UI, behavior, accessibility, or shared styles | Full `npm test` at both base paths ([how](.agents/skills/verifying-changes/SKILL.md#local-verification)); inspect affected pages per [`designing-ui`](.agents/skills/designing-ui/SKILL.md#visual-verification). |
| Anything a visitor loads: pages, styles, scripts, fonts, images | Keep PostHog web vitals green at p90; see [Web vitals](.agents/skills/verifying-changes/SKILL.md#web-vitals). |
| MCP snapshot, serializer, or Worker | The matching rows in the [MCP guide](docs/mcp.md#verification). |
| Build, test, or deployment pipeline | Both base-path suites locally; deployment must keep depending on passing checks. |

Report changes, results, and anything incomplete. Keep automated checks apart from manual review.

## Boundaries and Git

- When an instruction file and the code disagree, follow the code and fix the instruction in the same diff.
- Preserve unrelated user changes.
- Commit, push, deploy, force-push, delete broadly, or change external services (Notion included) only when the task authorizes it. Using a skill does not.
- Never commit secrets, private URLs, `node_modules/`, `.astro/`, `dist/`, browser binaries, or test artifacts.
- The repository is public. Diffs, PRs, and issue comments hold only what it already publishes: no session notes, unpublished employer detail, or tokens.
- Branches are `<type>/<short-description>` with a Conventional Commits type (`feat/mcp-guide-page`). Rename generated names such as `claude/<adjective>-<id>` before pushing.
- Changes reach `main` through a pull request. Merge only after CI is green, by the owner or with their authorization.
- Commits: English Gitmoji plus Conventional Commits, emoji matching the change: `✨ feat(home): add social sharing metadata`.
