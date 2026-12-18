---
name: editing-content
description: Rules for editorial content in `src/content/`: posts, projects, books and reviews, Home and CV copy, company logos, and the resume. Use when adding, editing, or publishing any of it.
---

# Editing content

Editorial content lives in `src/content/` and is validated by `src/content.config.ts`; invalid frontmatter fails the build on purpose. Use Markdown, and MDX only to embed a component. Use kebab-case slugs and ISO dates. Images need meaningful alt text unless decorative.

- Every `draft: true` entry is excluded from routes, indexes, and feeds in every environment. There is no draft preview.
- Published content also feeds the public snapshot at `/api/v1/content.json`, which the MCP server reads. A new schema field stays private until `src/utils/public-snapshot.ts` names it. See the [MCP guide](../../../docs/mcp.md).

## Posts

Required frontmatter: `title`, `description`, `publishedAt`, and `readingMinutes`; `topics` groups posts. Keep `draft: true` until the article is reviewed and its links checked.

## Projects

```sh
npm run content:add-project -- --slug project-slug --title "Real project title"
```

The command refuses an existing slug and creates a draft with TODO prompts for problem, constraints, decisions, contribution, outcome, and lessons. Replace every TODO before publishing, claim only outcomes you can support, and remove confidential details. `/projects/` links straight to each project's destinations; the role, problem, constraints, decisions, and bodies are kept as records (the MCP snapshot serves them) but not rendered. Set `cvRole` to a CV company name when a role on `/about/` already presents the project; the CV then leaves it out of Side projects, and `/projects/` still lists it.

Each card shows one image, first match wins:

1. **Added image:** `image: ./images/<slug>.<ext>`, a file the owner supplied, in `src/content/projects/images/`.
2. **Link preview:** the og:image of the project's main link, saved in `src/assets/projects/og/<slug>.<ext>` by `npm run content:fetch-project-images`. It runs by hand so builds never depend on other servers; it skips drafts, added images, and saved files (`-- --force` replaces one) and never edits content. Review and commit what it saves.
3. **Default:** `src/assets/projects/default.webp`, a crop of the village scene.

## Books

`src/content/books.json` holds the catalog: a unique kebab-case `id`, `title`, `author`, status `reading`, `finished`, or `wishlist`, and an optional rating from 0 to 5. A review is the Markdown file `src/content/book-reviews/<book-id>.md`, never a JSON field; its link appears only when the file is nonempty and the book is visible. Set `reviewLanguage: pt-BR` on a Portuguese review so the page labels its language.

```sh
npm run add:book -- --id author-book-title --title "Book title" --author "Author name" --status wishlist
```

Pass `--isbn` when the edition is known. The command validates the ISBN, rejects duplicate IDs, keeps the catalog sorted by title, and creates a draft; add verified metadata, then publish.

Covers load from each entry's `coverUrl`; do not copy them into the project. For a fallback cover, prefer a durable catalog URL (such as Open Library by ISBN) and never replace a cover that was supplied.

**Notion sync** (the `sync-notion-books` skill, which holds the import contract) owns only entries with `notionId`. It shows a normalized diff before importing, preserves hand-authored entries, unrelated fields, local reviews, and verified covers unless replacements are supplied, and never deletes an entry that disappeared from Notion. Notion identifiers and credentials stay out of the repository.

## Pages

Home and About copy lives in `src/content/pages/`, with a `kind` discriminator per page; behavior and layout stay in code. Each entry's `metaDescription` is its search-result description; the [`working-with-seo` skill](../working-with-seo/SKILL.md) covers how to write it.

- `about.md` (`kind: about`) holds the CV facts: keep experience in the CV's order, give each role a `location` and at least one highlight, add the company's website as `url`, and copy facts only from the published CV. Its phone number and email are never published: keep them out of content, code, tests, commits, and PRs.
- `home.md` (`kind: home`) holds the greeting, intro, prompt, and one choice per destination (`projects`, `posts`, `books`, `about`, and `mcp`, which hides while the MCP server is not advertised).
- `summary` and `highlights` accept `**bold**` and nothing else, rendered through `emphasisRuns` in `src/utils/format.ts`, never `set:html`.
- About `strengths` and `tools` are not shown on the CV; they only feed the MCP snapshot.
- About `tools` and profile `links` must be names in `src/config/profile.ts`, which pairs each link with its `PixelIcon` artwork; the build rejects unknown names. Draw a new profile icon before adding its link.

**Company logos:** save an official logo the owner supplied (SVG, or PNG/WebP at least 80×80px) in `src/content/pages/logos/<company-slug>.<ext>` and set `logo: ./logos/<file>` on the role. Never draw, trace, or generate one; a role without a logo shows a monogram.

**Resume PDF:** there is no separate file to maintain. Save as PDF opens the browser's print dialog for `/about/`, and the print styles in `src/styles/cv-print.css` turn the page into a conventional black-on-white CV. Edit `src/content/pages/about.md` and the PDF follows.

## Release checklist

- Claims are accurate and safe to publish, without hype.
- `draft` is false only when the page exists; dates are ISO; links resolve; images carry any required attribution.
- The [`working-with-seo` skill](../working-with-seo/SKILL.md) has run for the title, description, headings, and alt text.
- The AGENTS.md editorial-content row is verified ([how](../verifying-changes/SKILL.md)).
