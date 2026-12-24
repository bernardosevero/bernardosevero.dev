---
name: editing-content
description: Rules for editorial content in `src/content/`: posts, projects, books and reviews, Home and CV copy, company logos, and the resume. Use when adding, editing, or publishing any of it.
---

# Editing content

`src/content.config.ts` validates everything in `src/content/`. Invalid frontmatter fails the build on purpose.

- Show judgment, not only results: say why a decision was made.
- Markdown; MDX only to embed a component.
- Kebab-case slugs, ISO dates.
- Images need meaningful alt text unless decorative.
- `draft: true` hides an entry from routes, indexes, and feeds in every environment. There is no draft preview.
- Published content also feeds `/api/v1/content.json`, which the MCP server reads. A new schema field stays private until `src/utils/public-snapshot.ts` names it ([MCP guide](../../../docs/mcp.md)).

## Posts

- Required: `title`, `description`, `publishedAt`, `readingMinutes`. `topics` groups posts.
- Keep `draft: true` until the article is reviewed and its links checked.

## Projects

```sh
npm run content:add-project -- --slug project-slug --title "Real project title"
```

- The command refuses an existing slug. It creates a draft with TODO prompts: problem, constraints, decisions, contribution, outcome, lessons.
- Replace every TODO before publishing. Claim only outcomes you can support. Remove confidential details.
- `/projects/` links straight to each project's destinations. Role, problem, constraints, decisions, and body are kept as records for the MCP snapshot, not rendered.
- `cvRole`: set it to a CV company name when a role on `/about/` already presents the project. The CV then leaves it out of Side projects; `/projects/` still lists it.

Card image, first match wins:

1. **Added image:** `image: ./images/<slug>.<ext>`, an owner-supplied file in `src/content/projects/images/`.
2. **Link preview:** the og:image of the main link, saved to `src/assets/projects/og/<slug>.<ext>` by `npm run content:fetch-project-images`.
   - Run by hand, never in the build.
   - Skips drafts, added images, and saved files (`-- --force` replaces one). Never edits content.
   - Review and commit what it saves.
3. **Default:** `src/assets/projects/default.webp`, a crop of the village scene.

## Books

`src/content/books.json` is the catalog. Each entry: a unique kebab-case `id`, `title`, `author`, status (`reading`, `finished`, or `wishlist`), and an optional rating from 0 to 5.

```sh
npm run add:book -- --id author-book-title --title "Book title" --author "Author name" --status wishlist
```

- Pass `--isbn` when the edition is known. The command validates the ISBN, rejects duplicate IDs, keeps the catalog sorted by title, and creates a draft. Add verified metadata, then publish.
- **Reviews:** the Markdown file `src/content/book-reviews/<book-id>.md`, never a JSON field. Its link appears only when the file is nonempty and the book is visible. Set `reviewLanguage: pt-BR` on a Portuguese review.
- **Covers:** load from each entry's `coverUrl`; never copy them into the repository. A fallback cover uses a durable catalog URL (such as Open Library by ISBN). Never replace a supplied cover.
- **Notion sync** (the `sync-notion-books` skill holds the import contract):
  - Owns only entries with `notionId`.
  - Shows a normalized diff before importing.
  - Preserves hand-authored entries, unrelated fields, local reviews, and verified covers unless replacements are supplied.
  - Never deletes an entry that disappeared from Notion.
  - Notion identifiers and credentials stay out of the repository.

## Pages

Home and About copy lives in `src/content/pages/`, one `kind` per page. Behavior and layout stay in code. `metaDescription` is the search-result description; [`working-with-seo`](../working-with-seo/SKILL.md) covers how to write it.

- **`about.md`** (`kind: about`) holds the CV facts.
  - Copy facts only from the published CV, in its order.
  - Each role needs a `location`, at least one highlight, and the company's website as `url`.
  - The phone number and email are never published: keep them out of content, code, tests, commits, and PRs.
  - `strengths` and `tools` are not shown on the CV; they only feed the MCP snapshot.
  - `tools` and profile `links` must be names in `src/config/profile.ts`, which pairs each link with its `PixelIcon`. The build rejects unknown names. Draw a new profile icon before adding its link.
- **`home.md`** (`kind: home`) holds the greeting, intro, prompt, and one choice per destination: `projects`, `posts`, `books`, `about`, and `mcp` (hidden while the MCP server is not advertised).
- `summary` and `highlights` accept `**bold**` only, rendered by `emphasisRuns` in `src/utils/format.ts`, never `set:html`.
- **Company logos:** an official logo the owner supplied (SVG, or PNG/WebP at least 80×80px) in `src/content/pages/logos/<company-slug>.<ext>`, set as `logo: ./logos/<file>` on the role. Never draw, trace, or generate one; a role without a logo shows a monogram.
- **Resume PDF:** no separate file. Save as PDF opens the print dialog on `/about/`, and `src/styles/cv-print.css` prints a conventional black-on-white CV. Edit `src/content/pages/about.md` and the PDF follows.

## Release checklist

- Claims are accurate, safe to publish, and free of hype.
- `draft` is false only when the page exists. Dates are ISO. Links resolve. Images carry any required attribution.
- [`working-with-seo`](../working-with-seo/SKILL.md) has run for the title, description, headings, and alt text.
- The AGENTS.md editorial-content row is verified ([how](../verifying-changes/SKILL.md)).
