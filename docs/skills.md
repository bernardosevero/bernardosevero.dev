# Skills

A skill carries the workflow for one kind of task. Rules for every change belong in [AGENTS.md](../AGENTS.md) or a guide in `docs/`.

## Where a rule belongs

Take the first rung that fits:

1. **A test or linter**, when a check can see the violation.
2. **A skill**, when the rule applies to one kind of task.
3. **A guide in `docs/`**, when it applies to one area and is reached from the AGENTS.md table.
4. **AGENTS.md**, when nothing above can carry it; every line there loads in every session.

Write rules as invariants ("every tool is read-only") and say how each is enforced. State each fact once and link to it elsewhere.

## Repository skills

`.agents/skills/<name>/SKILL.md` is the source. `.claude/skills/<name>/SKILL.md` is a pointer that repeats only the frontmatter, because symlinks do not survive a Windows checkout; change a description in both together.

| Skill | Use when |
| --- | --- |
| [`implementing-mcp-tools`](../.agents/skills/implementing-mcp-tools/SKILL.md) | Adding or changing an MCP tool or the snapshot it reads |
| [`writing-pr-descriptions`](../.agents/skills/writing-pr-descriptions/SKILL.md) | Writing a pull request title and body |
| [`add-project`](../.agents/skills/add-project/SKILL.md) | Scaffolding a draft project |
| [`sync-notion-books`](../.agents/skills/sync-notion-books/SKILL.md) | Importing books, ratings, covers, and reviews from Notion |
| [`working-with-seo`](../.agents/skills/working-with-seo/SKILL.md) | Changing content, routes, head metadata, headings, images, crawl files, or structured data |

`add-project` and `sync-notion-books` began as the owner's personal Codex skills; the repository copies are now the source, so update or remove any personal copy.

## Keeping skills current

When a content schema or script changes, update the matching skill in the same task. The content scripts parse flags strictly with Node's `parseArgs` (an unknown or valueless flag fails), so skills pass only documented flags.
