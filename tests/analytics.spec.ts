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

/** Serves the analytics build and replaces the PostHog SDK with a recorder. */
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
    const captured: unknown[] = [];
    Object.assign(window, {
      captured,
      // `__SV` marks the SDK as already loaded, so the snippet calls this `init`.
      posthog: {
        __SV: 1,
        init: (_key: string, config: unknown) => Object.assign(window, { posthogConfig: config }),
        capture: (event: string, properties: unknown, options: unknown) =>
          captured.push({ event, properties, options }),
      },
    });
  });
  await page.goto(`${origin}${path}`);
}

/** The page is being left: the moment PostHog reports web vitals. */
const leavePage = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('pagehide')));

const captured = (page: Page) =>
  page.evaluate(
    () =>
      Reflect.get(window, 'captured') as {
        event: string;
        properties: Record<string, unknown>;
        options: unknown;
      }[],
  );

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
test('analytics names the elements behind a poor layout shift, once per page', async ({ page }) => {
  await openWithRecordedAnalytics(page, '/about/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const banner = document.createElement('div');
    banner.style.blockSize = '400px';
    document.querySelector('main')?.prepend(banner);
  });
  // A shift exists once the browser draws the new layout.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await leavePage(page);
  await leavePage(page);

  const reports = (await captured(page)).filter(({ event }) => event === 'poor_layout_shift');
  expect(reports).toHaveLength(1);
  const [{ properties, options }] = reports;
  expect(properties.cls).toBeGreaterThan(0.1);
  expect(properties.largest_shift_source).toMatch(/^\S+ > section\S*\.cv-sheet\S*: /);
  expect(properties.largest_shift_source).toMatch(/\d+,\d+ \d+x\d+ -> \d+,\d+ \d+x\d+$/);
  expect(JSON.parse(String(properties.shifts)).length).toBeGreaterThan(0);
  // The page is going away, so the report must survive it.
  expect(options).toEqual({ transport: 'sendBeacon' });
});

test('analytics sends no layout shift report for a page that stays still', async ({ page }) => {
  await openWithRecordedAnalytics(page, '/about/');
  await page.evaluate(() => document.fonts.ready);
  await leavePage(page);

  expect((await captured(page)).map(({ event }) => event)).not.toContain('poor_layout_shift');
});
