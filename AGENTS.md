# Project operating guide

Bernardo Severo's static portfolio, with a cozy medieval RPG atmosphere. Visitors must quickly understand his work, judgment, technologies, and how to reach him. Professional evidence and readable semantic HTML come first. [PRODUCT.md](PRODUCT.md) records who the site is for.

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

Each row is a trigger: it fires on what the change contains, whether you are writing it or reviewing it. Invoke the matching skill **first**. Skills live in `.agents/skills/`, with pointers in `.claude/skills/`.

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

- English for code, comments, docs, commits, frontmatter, and UI (`lang="en"`). Prose is precise and warm, without inflated claims or excessive RPG jokes.
- Never invent employers, responsibilities, metrics, testimonials, dates, ratings, or outcomes. Preserve supplied facts and names, remove confidential details, and publish only complete, verified content.
- Editorial prose lives in `src/content/`; behavior and reusable configuration live in code. Drafts and Notion rules are in [`editing-content`](.agents/skills/editing-content/SKILL.md).
- Core reading and navigation work without JavaScript. Every public page has useful metadata, canonical and social URLs, and a logical heading outline. Unfinished routes stay honestly unavailable.

## Implementation contracts

- Astro, strict TypeScript, static generation, and vanilla CSS. Prefer `.astro` components and small local scripts; add a framework, Tailwind, Sass, CSS-in-JS, or a component library only with user direction.
- No server runtime. The only server code is the read-only MCP Worker in `mcp/`, a separate deploy.
- Routes in `src/pages/`, shells in `src/layouts/`, components in `src/components/`, assets in `public/` or `src/assets/`, references and process notes in `docs/`.
- Build internal paths from `import.meta.env.BASE_URL`, so both `/` and `/bernardosevero.dev/` work.
- Shared styles, `/system/` specimens, and `tests/design-consistency.spec.ts` follow [`designing-ui`](.agents/skills/designing-ui/SKILL.md). Changing a test contract on purpose needs user direction and matching documentation.

## Code review rules

Apply to all new or modified code, including generated code, scripts, and tests. [Examples](docs/code-review.md).

- No nested ternaries; use `if`, `switch`, a lookup object, or a `Map`.
- Keep decisions and side effects explicit: one responsibility per function, meaningful names, comments only for reasons the code and docs do not give, existing helpers before new abstractions.
- Narrow types and validated boundaries. No `any`, unchecked or non-null assertions, or suppression comments. Handle missing DOM nodes and empty collections deliberately.
- Surface actionable failures; never swallow exceptions or promises. Preserve valid zero values, keyboard defaults, focus, and boundary behavior in refactors.
- Every bug fix ships with a test that reproduces it: confirm it fails without the fix, and name the bug in the test. When a test double hid the bug, make it behave like the real dependency.
- Inspect the full diff before finishing. Never weaken a check to make it pass.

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

Report changes, results, and anything incomplete, keeping automated checks apart from manual review.

## Boundaries and Git

- When an instruction file and the code disagree, follow the code and fix the instruction in the same diff.
- Preserve unrelated user changes. Commit, push, deploy, force-push, delete broadly, or change external services (Notion included) only when the task authorizes it; using a skill does not.
- Never commit secrets, private URLs, `node_modules/`, `.astro/`, `dist/`, browser binaries, or test artifacts.
- The repository is public: diffs, PRs, and issue comments hold only what it already publishes. No session notes, unpublished employer detail, or tokens.
- Branches are `<type>/<short-description>` with a Conventional Commits type (`feat/mcp-guide-page`). Rename generated names such as `claude/<adjective>-<id>` before pushing.
- Changes reach `main` through a pull request; invoke `writing-pr-descriptions` first. Merge only after CI is green, by the owner or with the owner's authorization.
- Commits use English Gitmoji plus Conventional Commits, with the emoji matching the change: `✨ feat(home): add social sharing metadata`.
