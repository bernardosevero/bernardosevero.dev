---
name: editing-agents-md
description: Decides where an agent rule belongs and keeps AGENTS.md, skills, and docs in step. Use before adding, editing, or removing an instruction in AGENTS.md, CLAUDE.md, `docs/`, `.agents/skills/`, `.claude/skills/`, or `.claude/rules/`.
---

# Editing agent instructions

`AGENTS.md` loads in every session, so each line there costs every task. Keep it an index of triggers.

## Where a rule belongs

Take the first rung that fits:

1. **A test or linter**, when a check can see the violation.
2. **A skill**, when the rule applies to one kind of task. Add its trigger to the AGENTS.md skills table, and a `.claude/rules/` file when a path pattern can name the task.
3. **A guide in `docs/`**, for architecture, deployment runbooks, and contracts people read, reached from the AGENTS.md guide table.
4. **AGENTS.md**, when nothing above can carry it.

A new file in `docs/` needs the owner to ask for that document in the current conversation. Otherwise extend the guide whose scope already covers the change, or put the context in the PR description.

Write rules as invariants ("every tool is read-only") and say how each is enforced, as `[test]` or `[review]` in the [MCP guide](../../../docs/mcp.md#invariants) does. State each fact once and link to it elsewhere.

## When instructions and code disagree

Follow the code, and fix the instruction in the same diff. A stale instruction is followed confidently, so it costs more than a missing one.

## Repository skills

- `.agents/skills/<name>/SKILL.md` is the source. Long reference material goes in `references/` beside it, linked from a table that says when to read each file.
- `.claude/skills/<name>/SKILL.md` is a pointer that repeats only the frontmatter, because symlinks do not survive a Windows checkout. Change a description in both together.
- `.claude/rules/<name>.md` takes `paths:` frontmatter, so Claude Code loads it only when matching files are touched. Keep each to a line or two that names the skill to invoke. Codex does not read these files, so the AGENTS.md table stays the source of truth.
- When a content schema or script changes, update the matching skill in the same task. The content scripts parse flags strictly with Node's `parseArgs` (an unknown or valueless flag fails), so skills pass only documented flags.
