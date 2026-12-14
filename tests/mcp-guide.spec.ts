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
    // MCP replaced System in the menu, which marks it current here.
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'MCP' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  test('every client has setup that works without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto('./mcp/');
      const choices = page.getByRole('group', { name: 'Your client' }).getByRole('radio');
      await expect(choices).toHaveCount(clients.length);

      for (const name of clients) {
        await page.getByRole('radio', { name, exact: true }).check();
        const shown = page.locator('.mcp-client:visible');
        // Exactly one setup shows: the chosen client's.
        await expect(shown).toHaveCount(1);
        await expect(shown.getByRole('heading', { level: 3 })).toHaveText(name);
        // Every client's setup names this server's address, and no copy button shows without JS.
        await expect(shown).toContainText(mcpServer.endpoint);
        await expect(shown.getByRole('button')).toHaveCount(0);
      }
    } finally {
      await context.close();
    }
  });

  test('the first client is chosen on arrival and arrow keys move the choice', async ({ page }) => {
    await page.goto('./mcp/');
    const first = page.getByRole('radio', { name: clients[0], exact: true });
    await expect(first).toBeChecked();
    await expect(page.locator('.mcp-client:visible h3')).toHaveText(clients[0]);

    await first.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: clients[1], exact: true })).toBeChecked();
    await expect(page.locator('.mcp-client:visible h3')).toHaveText(clients[1]);
  });

  test('client commands copy in one action', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('./mcp/');
    await page.getByRole('radio', { name: 'Claude Code', exact: true }).check();
    const claudeCode = page.locator('#client-claude-code');
    await claudeCode.getByRole('button', { name: 'Copy Claude Code Command' }).click();

    await expect(claudeCode.getByRole('status')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `claude mcp add --transport http ${mcpServer.name} ${mcpServer.endpoint}`,
    );
  });

  test('print shows every client setup without the picker', async ({ page }) => {
    await page.goto('./mcp/');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.mcp-client:visible')).toHaveCount(clients.length);
    await expect(page.getByRole('group', { name: 'Your client' })).toBeHidden();
  });

  test('the tools section lists the six tools the Worker serves', async ({ page }) => {
    await page.goto('./mcp/');
    const tools = page.locator('.mcp-tool');
    await expect(tools).toHaveCount(mcpToolSummaries.length);
    for (const [index, tool] of mcpToolSummaries.entries()) {
      await expect(tools.nth(index).getByRole('heading', { level: 3 })).toContainText(tool.name);
      // Bug: each card repeated the tool name as a title instead of saying what it returns.
      await expect(tools.nth(index)).toContainText(tool.description.split('. ')[0] ?? '');
    }
  });

  // Bug: the count was a hard-coded "Six" that would go stale when a tool was added.
  test('the tool count comes from the tool list', async ({ page }) => {
    await page.goto('./mcp/');
    await expect(page.locator('.mcp-tools').locator('xpath=preceding-sibling::p[1]')).toHaveText(
      `${mcpToolSummaries.length} tools, all read-only.`,
    );
  });

  test('the chosen client is marked by shape, not only by color', async ({ page }) => {
    await page.goto('./mcp/');
    const marker = (name: string) =>
      page
        .locator('.mcp-picker__choice', { hasText: name })
        .first()
        .evaluate((element) => getComputedStyle(element, '::before').clipPath);

    expect(await marker(clients[0])).toContain('polygon');
    expect(await marker(clients[2])).toBe('none');
  });

  test('client choices use the readable text face, not the pixel font', async ({ page }) => {
    await page.goto('./mcp/');
    const family = await page
      .locator('.mcp-picker__choice')
      .first()
      .evaluate((element) => getComputedStyle(element).fontFamily);
    expect(family).toContain('Alegreya');
  });

  // Bug: the gold ring was about 1.2:1 against the parchment it sits on.
  test('a keyboard-focused client choice shows the walnut focus ring', async ({ page }) => {
    await page.goto('./mcp/');
    // No pointer has been used, so programmatic focus counts as keyboard focus.
    await page.getByRole('radio', { name: clients[0], exact: true }).focus();
    const outline = await page
      .locator('.mcp-picker__choice')
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
      });
    expect(outline).toEqual({ style: 'solid', width: '3px', color: 'rgb(50, 27, 16)' });
  });

  // Bug: a reload or a shared link forgot which client the visitor had picked.
  test('the chosen client survives a reload through the URL', async ({ page }) => {
    await page.goto('./mcp/');
    await page.locator('.mcp-picker__choice', { hasText: clients[1] }).click();
    await expect(page).toHaveURL(/[?&]client=/);
    await page.reload();
    await expect(page.getByRole('radio', { name: clients[1], exact: true })).toBeChecked();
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
      const results = await new AxeBuilder({ page }).include('main').analyze();
      expect(results.violations).toEqual([]);

      // Every client's setup fits the page once chosen.
      for (const name of clients) {
        await page.getByRole('radio', { name, exact: true }).check();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
      }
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
