---
name: editing-agents-md
description: Decides where an agent rule belongs and keeps AGENTS.md, skills, and docs in step. Use before adding, editing, or removing an instruction in AGENTS.md, CLAUDE.md, `docs/`, `.agents/skills/`, `.claude/skills/`, or `.claude/rules/`.
---

# Editing agent instructions

`AGENTS.md` loads in every session, so every line costs every task. Keep it an index of triggers.

## Where a rule belongs

First rung that fits:

1. **Test or linter:** a check can see the violation.
2. **Skill:** the rule applies to one kind of task. Add its trigger to the AGENTS.md skills table, plus a `.claude/rules/` file when a path pattern names the task.
3. **Guide in `docs/`:** architecture, deployment runbooks, and contracts people read. Link it from the AGENTS.md guide table.
4. **AGENTS.md:** nothing above can carry it.

- A new `docs/` file needs the owner to ask for that document in the current conversation. Otherwise extend the guide that already covers the change, or put the context in the PR description.
- Write rules as invariants ("every tool is read-only") and say how each is enforced, like the `[test]` and `[review]` tags in the [MCP guide](../../../docs/mcp.md#invariants).
- State each fact once; link to it elsewhere.

## Write it short

- One fact per bullet or sentence. Prefer bullets and tables to paragraphs.
- Name the file, command, or value; cut the narration around it.
- Keep only the reason a rule exists when the code does not show it.

## When instructions and code disagree

Follow the code and fix the instruction in the same diff. A stale instruction gets followed confidently, so it costs more than a missing one.

## Repository skills

- `.agents/skills/<name>/SKILL.md` is the source. Long reference material goes in `references/`, linked from a table that says when to read each file.
- `.claude/skills/<name>/SKILL.md` is a pointer that repeats only the frontmatter, because symlinks do not survive a Windows checkout. Change a description in both.
- `.claude/rules/<name>.md` takes `paths:` frontmatter, so Claude Code loads it only when matching files change. Keep it to a line naming the skill. Codex ignores these files, so the AGENTS.md table stays the source of truth.
- When a content schema or script changes, update the matching skill in the same task. Content scripts parse flags strictly with Node's `parseArgs` (unknown or valueless flags fail), so skills pass only documented flags.
