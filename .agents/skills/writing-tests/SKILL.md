---
name: writing-tests
description: Rules for adding or changing a test in `tests/` (Playwright) or `mcp/test/` (Vitest), including the reproducing test every bug fix needs. Use when a change touches what a test asserts or how it sets up; renames and formatting are exempt.
---

# Writing tests

1. **A bug fix starts with its test.** Reproduce the bug, confirm the test fails without the fix, and name the bug in it. If a test double hid the bug, make the double behave like the real dependency.
2. **Assert behavior, not implementation.** Test what a visitor or caller sees. Cover empty collections, valid zero values, unsupported keys, focus, and missing markup.
3. **Stay off the network.**
   - `playwright.config.ts` makes every host except `127.0.0.1` and `localhost` fail at once, so remote covers or analytics never stall a load.
   - A test that needs a remote response fulfills it with `page.route`.
   - Worker tests replace `fetch` with `vi.stubGlobal` ([MCP guide](../../../docs/mcp.md#platform-facts)).
4. **Never weaken a contract.** `tests/design-consistency.spec.ts` and the SEO, accessibility, and web-vitals budgets change only with the owner's direction and matching docs. Never loosen an assertion to pass.
5. **Run at both base paths** for anything a route renders ([how](../verifying-changes/SKILL.md#local-verification)). Iterate with `npm test -- tests/<file>.spec.ts`, then run the full suite.
