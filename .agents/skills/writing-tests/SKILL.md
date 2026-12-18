---
name: writing-tests
description: Rules for adding or changing a test in `tests/` (Playwright) or `mcp/test/` (Vitest), including the reproducing test every bug fix needs. Use when a change touches what a test asserts or how it sets up; renames and formatting are exempt.
---

# Writing tests

1. **A bug fix starts with its test.** Write a test that reproduces the bug, confirm it fails without the fix, and name the bug in the test. When a test double hid the bug, make the double behave like the real dependency.
2. **Assert behavior, not implementation.** Test what a visitor or caller sees. Cover the edges that matter here: empty collections, valid zero values, unsupported keys, focus, and missing markup.
3. **Stay off the network.** `playwright.config.ts` makes every host but `127.0.0.1` and `localhost` fail at once, so a remote cover or analytics call can never stall a page's load event. A test that needs a remote response fulfills it with `page.route`. Worker tests replace `fetch` with `vi.stubGlobal` ([MCP guide](../../../docs/mcp.md#platform-facts)).
4. **Contracts are not weakened.** `tests/design-consistency.spec.ts` and the SEO, accessibility, and web-vitals budgets change only with the owner's direction and matching documentation. Never loosen an assertion to make it pass.
5. **Run it at both base paths** for anything a route renders ([how](../verifying-changes/SKILL.md#local-verification)); iterate on one file with `npm test -- tests/<file>.spec.ts`, then run the full suite.
