import { test, expect } from '@playwright/test';
import process from 'node:process';
import AxeBuilder from '@axe-core/playwright';
import { advertiseMcpServer, mcpServer } from '../src/config/mcp';
import { mcpClientSetups } from '../src/config/mcp-clients';
import { mcpToolSummaries } from '../src/config/mcp-tools';

const basePath = `${(process.env.BASE_PATH || '/').replace(/\/+$/, '')}/`;
const siteURL = process.env.SITE_URL || 'https://bernardosevero.dev';

// Every guide test below expects setup content, which renders only while the server is advertised.
const guideTestsSkipped = !advertiseMcpServer;

const sections = [
  'What it is',
  'Try asking',
  'Connect your agent',
  'Tools',
  'How it works',
  'Source',
];
const clients = [
  'ChatGPT',
  'Claude (web and desktop apps)',
  'Claude Code',
  'Codex',
  'Cursor',
  'Gemini CLI',
  'OpenCode',
  'VS Code',
  'Windsurf',
  'Anything else',
];

test.describe('the guide while the server is advertised', () => {
  test.skip(guideTestsSkipped, 'Setup content renders only while the server is advertised.');

  test('the guide has metadata, one h1, and its sections in order', async ({ page }) => {
    await page.goto('./mcp/');
    const canonical = new URL(`${basePath}mcp/`, siteURL).href;

    await expect(page).toHaveTitle('Ask your AI about me — Bernardo Severo');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /read-only/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ask your AI');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(sections);
    // The guide is reached from Home and the CV, not from a menu button.
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: /MCP/ }),
    ).toHaveCount(0);
  });

  test('every client has setup that works without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto('./mcp/');
      const disclosures = page.locator('.mcp-client');
      await expect(disclosures.locator('summary')).toHaveText(clients);

      for (const disclosure of await disclosures.all()) {
        const value = disclosure.locator('code').first();
        await expect(value).toBeHidden();
        await disclosure.locator('summary').click();
        await expect(value).toBeVisible();
        // Every client's setup names this server's address, and no copy button shows without JS.
        await expect(disclosure).toContainText(mcpServer.endpoint);
        await expect(disclosure.getByRole('button')).toHaveCount(0);
      }
    } finally {
      await context.close();
    }
  });

  test('client commands copy in one action', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('./mcp/');
    const claudeCode = page.locator('#client-claude-code');
    await claudeCode.locator('summary').click();
    await claudeCode.getByRole('button', { name: 'Copy Claude Code Command' }).click();

    await expect(claudeCode.getByRole('status')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `claude mcp add --transport http ${mcpServer.name} ${mcpServer.endpoint}`,
    );
  });

  test('the tools section lists the six tools the Worker serves', async ({ page }) => {
    await page.goto('./mcp/');
    const tools = page.locator('.mcp-tool');
    await expect(tools).toHaveCount(mcpToolSummaries.length);
    for (const [index, tool] of mcpToolSummaries.entries()) {
      await expect(tools.nth(index).getByRole('heading', { level: 3 })).toContainText(tool.name);
      await expect(tools.nth(index).getByRole('heading', { level: 3 })).toContainText(tool.title);
      await expect(tools.nth(index)).toContainText(tool.description);
    }
  });

  // Bug: the count was a hard-coded "Six" that would go stale when a tool was added.
  test('the tool count comes from the tool list', async ({ page }) => {
    await page.goto('./mcp/');
    await expect(page.locator('.mcp-tools').locator('xpath=preceding-sibling::p[1]')).toHaveText(
      `${mcpToolSummaries.length} tools, all read-only.`,
    );
  });

  // Bug: display: flex on summary dropped the native marker, so only a border showed the state.
  test('each client disclosure shows open or closed by shape', async ({ page }) => {
    await page.goto('./mcp/');
    const client = page.locator('.mcp-client').first();
    const summary = client.locator('summary');
    const glyph = () =>
      summary.evaluate((element) => getComputedStyle(element, '::before').content);

    expect(await glyph()).toContain('▶');
    await summary.click();
    await expect(client).toHaveAttribute('open', '');
    expect(await glyph()).toContain('▼');
  });

  // Bug: summaries fell back to the browser's focus ring instead of the shared gold one.
  test('client summaries show the gold focus ring', async ({ page }) => {
    await page.goto('./mcp/');
    const summary = page.locator('.mcp-client summary').first();
    // No pointer has been used, so programmatic focus counts as keyboard focus.
    await summary.focus();
    const outline = await summary.evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
    });
    expect(outline).toEqual({ style: 'solid', width: '3px', color: 'rgb(248, 196, 84)' });
  });

  test('example questions only name real tools', async ({ page }) => {
    await page.goto('./mcp/');
    const names = new Set(mcpToolSummaries.map((tool) => tool.name));
    const named = await page.locator('.mcp-questions code').allTextContents();
    expect(named.length).toBeGreaterThan(0);
    for (const name of named) expect(names).toContain(name);
  });

  test('the snapshot link is base-aware', async ({ page }) => {
    await page.goto('./mcp/');
    await expect(page.getByRole('link', { name: 'read it yourself' })).toHaveAttribute(
      'href',
      `${basePath}api/v1/content.json`,
    );
  });

  for (const width of [320, 390, 1586]) {
    test(`the guide has no accessibility violations or overflow at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('./mcp/');
      for (const summary of await page.locator('.mcp-client summary').all()) await summary.click();

      const results = await new AxeBuilder({ page }).include('main').analyze();
      expect(results.violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });
  }
});

// Bug: npx ran whatever mcp-remote version npm served, so a compromised release would run unreviewed.
test('every mcp-remote command pins a version', () => {
  const values = mcpClientSetups(mcpServer).flatMap(({ snippets }) =>
    snippets.map(({ value }) => value),
  );
  const bridgeValues = values.filter((value) => value.includes('mcp-remote'));

  expect(bridgeValues.length).toBeGreaterThan(0);
  for (const value of bridgeValues) {
    expect(value).toMatch(/mcp-remote@\d+\.\d+\.\d+/);
    expect(value).not.toMatch(/mcp-remote(?!@)/);
  }
});
