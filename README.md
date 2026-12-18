# ⚔️ Bernardo Severo's Personal Website  

> A portfolio disguised as a cozy RPG menu. No dragons were harmed; several CSS gradients were.

This is the source of [Bernardo Severo's portfolio](https://bernardosevero.dev/): a small, static Astro site where recruiters and curious humans can explore projects, writing, experience, tools, and books without fighting a cookie banner boss.

## 🗺️ What lives here?

- 🛡️ **Character Sheet** — a CV-style about page with experience, skills, and education.
- 📜 **Quest Log** — projects and the decisions behind them.
- ✍️ **Journal** — random texts, engineering notes, and lessons learned.
- 📚 **Reading Codex** — books, ratings, and optional reviews.
- 🎨 **Design System** — the live tokens and components at [`/system/`](https://bernardosevero.dev/system/).

## 🧪 Start the local quest

You need Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:4321/`. Astro will reload the page while you edit. PostHog analytics stays off unless `PUBLIC_POSTHOG_KEY` and `PUBLIC_POSTHOG_HOST` are both set (see `.env.example`). Production sends through a reverse proxy, so it also sets `PUBLIC_POSTHOG_UI_HOST`.

Useful spells:

```sh
npm run check              # Type-check Astro and TypeScript
npm run build              # Forge the static production build
npm run preview            # Preview the build locally
npm test                   # Run browser, layout, and accessibility checks
```

The first browser-test run may need `npx playwright install chromium`.

## 🔮 Ask the oracle (MCP)

The portfolio has a public, read-only [MCP](https://modelcontextprotocol.io/) server, so an AI assistant can answer questions about Bernardo's profile, projects, posts, and reading list from the published content. It needs no account or key.

```text
https://mcp.bernardosevero.dev/mcp
```

Add it to Claude Code or Codex from a terminal:

```sh
claude mcp add --transport http bernardosevero https://mcp.bernardosevero.dev/mcp
codex mcp add bernardosevero --url https://mcp.bernardosevero.dev/mcp
```

Then ask something like "What has Bernardo built with Go?". The [MCP guide](https://bernardosevero.dev/mcp/) covers ChatGPT, Claude, Cursor, Gemini CLI, VS Code, and other clients. To work on the server itself, read [docs/mcp.md](docs/mcp.md).

## 🧰 The tech stack

- [Astro](https://astro.build/) for static pages and content collections.
- TypeScript for schemas and behavior that should not be mysterious.
- Vanilla CSS for tokens, shared primitives, and route composition.
- Markdown/MDX for posts and projects; a single JSON book catalog with separate Markdown reviews; Markdown for page copy.
- [Playwright](https://playwright.dev/) + [axe-core](https://github.com/dequelabs/axe-core) for behavior, overflow, and automated accessibility checks.
- [PostHog](https://posthog.com/) for product analytics.

## ✍️ Add content, not components

Content lives under `src/content/` and is validated by `src/content.config.ts`.

Create a safe project draft:

```sh
npm run content:add-project -- --slug reliable-ai-agents --title "Reliable AI Agents"
```

Add a book as an unpublished draft in `src/content/books.json`:

```sh
npm run add:book -- --id author-book-title --title "Book title" --author "Author name" --status wishlist
```

Write an optional review in `src/content/book-reviews/author-book-title.md`.

Import normalized book data produced from Notion:

```sh
npm run content:import-books -- --input [path]\books.json
```

The repository skills `add-project` and `sync-notion-books` automate those workflows. Read the [`editing-content` skill](.agents/skills/editing-content/SKILL.md) before publishing.

## 🏰 Map of the codebase

```text
src/
├── components/      Reusable RPG interface primitives
├── content/         Markdown, MDX, and the JSON book catalog
├── layouts/         Shared document shell
├── pages/           Astro routes
└── styles/          Tokens, foundations, and route composition
```

Start with [AGENTS.md](AGENTS.md) for the project's rules and [architecture.md](docs/architecture.md) for the guided tour. Production components and the live `/system/` page define the design; the [`designing-ui` skill](.agents/skills/designing-ui/SKILL.md) holds its rules.

## 🚀 Deployment

Pushes to `main` run type checking, production builds, and browser tests before deploying the verified output to Cloudflare Pages. The production target is [bernardosevero.dev](https://bernardosevero.dev/).

Made with parchment, pixels, and a healthy suspicion of unnecessary JavaScript. 🌿
