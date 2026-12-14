import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { buildSite, copySite } from './support/isolated-site';

interface CapturedEvent {
  event: string;
  properties: Record<string, unknown>;
}

interface PostHogConfig {
  api_host?: string;
  ui_host?: string;
  before_send?: (event: CapturedEvent | null) => CapturedEvent | null;
}

const exception = (value: string): CapturedEvent => ({
  event: '$exception',
  properties: { $exception_list: [{ type: 'Error', value }] },
});

/** Builds the site alone with these PostHog settings and returns its Home page HTML. */
async function buildHome(root: string, env: Record<string, string>): Promise<string> {
  await copySite(root);
  await buildSite(root, '/', env);
  return readFile(join(root, 'dist/index.html'), 'utf8');
}

/** Opens `html` and returns the config the snippet passes to `posthog.init`. */
async function initConfig(page: Page, html: string): Promise<PostHogConfig> {
  await page.route('https://site.test/**', (route) =>
    route.request().resourceType() === 'document'
      ? route.fulfill({ contentType: 'text/html', body: html })
      : route.abort(),
  );
  await page.addInitScript(() => {
    Object.assign(window, {
      // `__SV` marks the SDK as already loaded, so the snippet calls this `init`.
      posthog: {
        __SV: 1,
        init: (_key: string, config: unknown) => Object.assign(window, { posthogConfig: config }),
      },
    });
  });
  await page.goto('https://site.test/');
  return page.evaluate(() => {
    const { posthogConfig } = window as unknown as { posthogConfig: PostHogConfig };
    return { api_host: posthogConfig.api_host, ui_host: posthogConfig.ui_host };
  });
}

// Bug: Instagram's in-app browser injects a script whose failures were reported as site errors.
test('analytics drops in-app browser bridge errors and keeps every other event', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  const html = await buildHome(testInfo.outputPath('site'), {
    PUBLIC_POSTHOG_KEY: 'test-key',
    PUBLIC_POSTHOG_HOST: 'https://analytics.test',
  });
  // Without a UI host the SDK keeps its own default.
  expect(await initConfig(page, html)).toEqual({
    api_host: 'https://analytics.test',
    ui_host: undefined,
  });

  const sent = (events: (CapturedEvent | null)[]) =>
    page.evaluate((candidates) => {
      const { posthogConfig } = window as unknown as { posthogConfig: PostHogConfig };
      const { before_send: beforeSend } = posthogConfig;
      return candidates.map((event) => (beforeSend ? beforeSend(event) : event));
    }, events);

  const kept = [
    exception('Cannot read properties of null'),
    { event: '$exception', properties: {} },
    { event: '$pageview', properties: {} },
    null,
  ];
  expect(await sent([exception('Error invoking postMessage: Java object is gone')])).toEqual([
    null,
  ]);
  expect(await sent(kept)).toEqual(kept);
});

// Bug: CI sets PUBLIC_POSTHOG_UI_HOST for the real build, and test builds inherited it, so the
// main branch failed the analytics test and skipped the deploy on 13 December 2026.
test('a test build ignores the PostHog settings of the environment it runs in', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  const runner = { ...process.env };
  Object.assign(process.env, {
    PUBLIC_POSTHOG_KEY: 'runner-key',
    PUBLIC_POSTHOG_HOST: 'https://runner-proxy.test',
    PUBLIC_POSTHOG_UI_HOST: 'https://runner-ui.test',
  });
  try {
    const html = await buildHome(testInfo.outputPath('site'), {
      PUBLIC_POSTHOG_KEY: 'test-key',
      PUBLIC_POSTHOG_HOST: 'https://analytics.test',
    });
    expect(await initConfig(page, html)).toEqual({
      api_host: 'https://analytics.test',
      ui_host: undefined,
    });
  } finally {
    for (const name of ['PUBLIC_POSTHOG_KEY', 'PUBLIC_POSTHOG_HOST', 'PUBLIC_POSTHOG_UI_HOST']) {
      const value = runner[name];
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('analytics sends through the reverse proxy and links to the PostHog app', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  const html = await buildHome(testInfo.outputPath('site'), {
    PUBLIC_POSTHOG_KEY: 'test-key',
    PUBLIC_POSTHOG_HOST: 'https://proxy.test',
    PUBLIC_POSTHOG_UI_HOST: 'https://us.posthog.com',
  });

  expect(await initConfig(page, html)).toEqual({
    api_host: 'https://proxy.test',
    ui_host: 'https://us.posthog.com',
  });
});

test('a build without a PostHog host renders no analytics script', async ({}, testInfo) => {
  test.setTimeout(180_000);
  const html = await buildHome(testInfo.outputPath('site'), {
    PUBLIC_POSTHOG_KEY: 'test-key',
    PUBLIC_POSTHOG_HOST: '',
    PUBLIC_POSTHOG_UI_HOST: 'https://us.posthog.com',
  });

  expect(html).not.toContain('posthog.init');
  expect(html).not.toContain('us.posthog.com');
});
