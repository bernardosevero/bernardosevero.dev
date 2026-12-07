import { test, expect, type Page } from '@playwright/test';
import process from 'node:process';
import AxeBuilder from '@axe-core/playwright';
import { advertiseMcpServer, mcpServer } from '../src/config/mcp';

const basePath = `${(process.env.BASE_PATH || '/').replace(/\/+$/, '')}/`;
const specimenEndpoint = 'https://mcp.example.dev/mcp';
const guideHref = `${basePath}mcp/`;

function relativeLuminance(rgb: string): number {
  const channels = rgb.match(/\d+/g)?.slice(0, 3).map(Number);
  if (!channels || channels.length !== 3) throw new Error(`Unexpected color: ${rgb}`);
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
}

async function grantClipboard(page: Page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
}

test('the System specimen is one sentence, the URL with a copy button, and a guide link', async ({
  page,
}) => {
  await page.goto('./system/');
  const block = page.locator('.mcp-connect-specimen .mcp-connect');

  await expect(block).toHaveCount(1);
  await expect(block.locator('code')).toHaveText(specimenEndpoint);
  await expect(block.getByRole('button', { name: 'Copy MCP server URL' })).toBeVisible();
  await expect(block.getByRole('link', { name: /Setup for every agent/ })).toHaveAttribute(
    'href',
    guideHref,
  );
  // The specimen must never advertise the real server while it may be offline.
  expect(await block.textContent()).not.toContain(mcpServer.endpoint);
});

test('copying announces Copied in a status region and puts the exact value on the clipboard', async ({
  page,
}) => {
  await grantClipboard(page);
  await page.goto('./system/');
  const block = page.locator('.mcp-connect-specimen .mcp-connect');
  const status = block.getByRole('status');

  await expect(status).toHaveText('');
  await block.getByRole('button', { name: 'Copy MCP server URL' }).click();
  await expect(status).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(specimenEndpoint);
  // The confirmation clears so the next copy is announced again.
  await expect(status).toHaveText('', { timeout: 5_000 });
});

test('copying keeps whitespace that belongs to the value (bug: the copy was trimmed)', async ({
  page,
}) => {
  await grantClipboard(page);
  await page.goto('./system/');
  const root = page.locator('.copy-code-specimen .copy-code').first();
  // Spaces only: the system clipboard may rewrite line endings.
  const value = '  indented value  ';
  await root.evaluate((element, text) => {
    if (!(element instanceof HTMLElement)) throw new Error('Copy code root is not an element.');
    element.dataset.copyText = text;
  }, value);

  await root.getByRole('button', { name: 'Copy example URL' }).click();
  await expect(root.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value);
});

test('a multi-line value is copied with its line breaks', async ({ page }) => {
  await grantClipboard(page);
  await page.goto('./system/');
  const block = page.locator('.copy-code-specimen .copy-code--block');

  await block.getByRole('button', { name: 'Copy example configuration' }).click();
  await expect(block.getByRole('status')).toHaveText('Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(JSON.parse(copied)).toEqual({ mcpServers: { example: { url: specimenEndpoint } } });
});

// Bug: a second copy wrote the same "Copied" text, which screen readers do not announce again.
test('a repeated copy empties the status before announcing again', async ({ page }) => {
  await grantClipboard(page);
  await page.goto('./system/');
  const block = page.locator('.mcp-connect-specimen .mcp-connect');
  await block.getByRole('status').evaluate((status) => {
    const texts: string[] = [];
    new MutationObserver(() => texts.push(status.textContent ?? '')).observe(status, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    Object.assign(window, { statusTexts: texts });
  });
  const button = block.getByRole('button', { name: 'Copy MCP server URL' });

  await button.click();
  await expect(block.getByRole('status')).toHaveText('Copied');
  await button.click();
  await expect
    .poll(() =>
      page.evaluate(
        () => Reflect.get(window, 'statusTexts').filter((text: string) => text === 'Copied').length,
      ),
    )
    .toBe(2);
  const texts: string[] = await page.evaluate(() => Reflect.get(window, 'statusTexts'));
  const first = texts.indexOf('Copied');
  const second = texts.indexOf('Copied', first + 1);
  expect(texts.slice(first + 1, second)).toContain('');
});

// Bug: --on-green text sat on a lighter green gradient at about 3.3:1, below WCAG AA for small text.
test('the copy button text meets 4.5:1 contrast', async ({ page }) => {
  await page.goto('./system/');
  const button = page.locator('.copy-code-specimen').getByRole('button').first();
  const colors = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return { image: style.backgroundImage, background: style.backgroundColor, text: style.color };
  });
  // A solid background is what makes the ratio measurable.
  expect(colors.image).toBe('none');
  expect(contrastRatio(colors.text, colors.background)).toBeGreaterThanOrEqual(4.5);
});

// Bug: the Copy button and its status printed on paper, where they do nothing.
test('copy controls are hidden in print', async ({ page }) => {
  await page.goto('./system/');
  const button = page.locator('.copy-code-specimen').getByRole('button').first();
  await expect(button).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(button).toBeHidden();
});

test('a rejected copy says so instead of claiming success', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await page.goto('./system/');
  const block = page.locator('.mcp-connect-specimen .mcp-connect');

  await block.getByRole('button', { name: 'Copy MCP server URL' }).click();
  await expect(block.getByRole('status')).toHaveText(/Copy failed/);
});

test('without JavaScript the value stays selectable text and no copy button shows', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('./system/');
    const block = page.locator('.mcp-connect-specimen .mcp-connect');
    await expect(block.locator('code')).toHaveText(specimenEndpoint);
    await expect(block.getByRole('button')).toHaveCount(0);
    expect(await block.locator('code').evaluate((code) => getComputedStyle(code).userSelect)).toBe(
      'all',
    );
  } finally {
    await context.close();
  }
});

test('the connect specimens have no accessibility violations', async ({ page }) => {
  await page.goto('./system/');
  const results = await new AxeBuilder({ page })
    .include('.mcp-connect-specimen')
    .include('.copy-code-specimen')
    .analyze();
  expect(results.violations).toEqual([]);
});

for (const width of [320, 390, 1586]) {
  test(`long values wrap inside the connect block at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./system/');
    for (const selector of ['.mcp-connect-specimen', '.copy-code-specimen']) {
      const block = page.locator(selector);
      await block.scrollIntoViewIfNeeded();
      const overflow = await block.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const escaping = [...element.querySelectorAll('code, pre, button')].filter((child) => {
          const rect = child.getBoundingClientRect();
          return rect.left < box.left - 1 || rect.right > box.right + 1;
        });
        return {
          scrolls: element.scrollWidth > element.clientWidth + 1,
          escaping: escaping.length,
        };
      });
      expect(overflow).toEqual({ scrolls: false, escaping: 0 });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}

test('the connect block is left out of print', async ({ page }) => {
  await page.goto('./system/');
  const block = page.locator('.mcp-connect-specimen .mcp-connect');
  await expect(block).toBeVisible();

  await page.emulateMedia({ media: 'print' });
  await expect(block).toBeHidden();
});

test('the CV page advertises the server only while the switch is on', async ({ page }) => {
  await page.goto('./about/');
  const ribbon = page.locator('.cv-header .mcp-connect');
  const contactLink = page
    .getByRole('navigation', { name: /Professional profiles/ })
    .getByRole('link', { name: 'Ask AI' });

  if (!advertiseMcpServer) {
    await expect(ribbon).toHaveCount(0);
    await expect(contactLink).toHaveCount(0);
    expect(await page.content()).not.toContain(new URL(mcpServer.endpoint).host);
    return;
  }

  // The ribbon replaces the former sidebar block.
  await expect(page.locator('.cv-sidebar .mcp-connect')).toHaveCount(0);
  await expect(ribbon.locator('code')).toHaveText(mcpServer.endpoint);
  await expect(ribbon.getByRole('link', { name: /Setup for every agent/ })).toHaveAttribute(
    'href',
    guideHref,
  );
  await expect(contactLink).toHaveAttribute('href', guideHref);
  const results = await new AxeBuilder({ page }).include('.cv-header').analyze();
  expect(results.violations).toEqual([]);

  await page.emulateMedia({ media: 'print' });
  await expect(ribbon).toBeHidden();
  await expect(contactLink).toBeHidden();
});

test('Home offers the MCP guide in its dialogue only while the switch is on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const choice = page
    .getByRole('navigation', { name: 'Where would you like to go?' })
    .getByRole('link', { name: /Ask your AI about me/ });

  if (!advertiseMcpServer) {
    await expect(choice).toHaveCount(0);
    return;
  }

  await expect(choice).toHaveAttribute('href', guideHref);
  await expect(choice).toContainText('MCP');
});

test('the advertised server matches the Worker and its documented address', () => {
  expect(mcpServer).toEqual({
    name: 'bernardosevero',
    endpoint: 'https://mcp.bernardosevero.dev/mcp',
  });
});
