import { test, expect, type Page } from '@playwright/test';
import { stat } from 'node:fs/promises';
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

const origin = 'https://site.test';
let dist = '';

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({}, testInfo) => {
  test.setTimeout(180_000);
  const root = testInfo.outputPath('site');
  await copySite(root);
  await buildSite(root, '/', {
    PUBLIC_POSTHOG_KEY: 'test-key',
    PUBLIC_POSTHOG_HOST: 'https://analytics.test',
  });
  dist = join(root, 'dist');
});

/** Serves the analytics build and records the config the page gives PostHog. */
async function openWithRecordedAnalytics(page: Page, path: string) {
  await page.route(`${origin}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const file = join(dist, pathname.endsWith('/') ? `${pathname}index.html` : pathname);
    const exists = await stat(file).then(
      (found) => found.isFile(),
      () => false,
    );
    await (exists ? route.fulfill({ path: file }) : route.fulfill({ status: 404 }));
  });
  await page.addInitScript(() => {
    Object.assign(window, {
      // `__SV` marks the SDK as already loaded, so the snippet calls this `init`.
      posthog: {
        __SV: 1,
        init: (_key: string, config: unknown) => Object.assign(window, { posthogConfig: config }),
      },
    });
  });
  await page.goto(`${origin}${path}`);
}

// Bug: Instagram's in-app browser injects a script whose failures were reported as site errors.
test('analytics drops in-app browser bridge errors and keeps every other event', async ({
  page,
}) => {
  await openWithRecordedAnalytics(page, '/');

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

// Production reported poor CLS that no lab run reproduced, and PostHog gave no cause.
// `web_vitals` stays unset, so PostHog's project setting still decides whether vitals are on.
test('analytics records which element moved in each layout shift score', async ({ page }) => {
  await openWithRecordedAnalytics(page, '/');
  const capturePerformance: unknown = await page.evaluate(
    () =>
      (window as unknown as { posthogConfig: { capture_performance?: unknown } }).posthogConfig
        .capture_performance,
  );

  expect(capturePerformance).toEqual({ web_vitals_attribution: ['CLS', 'INP', 'LCP'] });
});
