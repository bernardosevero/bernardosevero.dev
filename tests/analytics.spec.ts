import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildSite, copySite } from './support/isolated-site';

interface CapturedEvent {
  event: string;
  properties: Record<string, unknown>;
}

const exception = (value: string): CapturedEvent => ({
  event: '$exception',
  properties: { $exception_list: [{ type: 'Error', value }] },
});

// Bug: Instagram's in-app browser injects a script whose failures were reported as site errors.
test('analytics drops in-app browser bridge errors and keeps every other event', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  const root = testInfo.outputPath('site');
  await copySite(root);
  await buildSite(root, '/', {
    PUBLIC_POSTHOG_KEY: 'test-key',
    PUBLIC_POSTHOG_HOST: 'https://analytics.test',
  });
  const body = await readFile(join(root, 'dist/index.html'), 'utf8');
  await page.route('https://site.test/**', (route) =>
    route.request().resourceType() === 'document'
      ? route.fulfill({ contentType: 'text/html', body })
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

  const sent = (events: (CapturedEvent | null)[]) =>
    page.evaluate((candidates) => {
      const { posthogConfig } = window as unknown as {
        posthogConfig: { before_send?: (event: CapturedEvent | null) => CapturedEvent | null };
      };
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
