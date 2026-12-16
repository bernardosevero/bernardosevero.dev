import { test, expect, type Page } from '@playwright/test';

// PostHog reports field Core Web Vitals at p90; this lab check guards the one metric a static
// build controls deterministically. "Good" CLS is at most 0.1 (web.dev); the budget keeps margin.
const clsBudget = 0.05;

// A first visit, when fonts and images arrive after the first paint, is when a page jumps.
const fontDelayMs = 800;

// Stands in for remote book covers, which can take over 30s: late, and not at their layout size.
const remoteCover =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600"/></svg>';

const routes = [
  '',
  'about/',
  'projects/',
  'posts/',
  // An article, for its images and long prose.
  'posts/building-my-portfolio-with-a-design-system-and-llms/',
  'reading/',
  'mcp/',
  'system/',
];
const viewports = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

interface Shift {
  value: number;
  startTime: number;
  sources: string[];
}

/** Records layout shifts from navigation start, before any page script runs. */
async function recordLayoutShifts(page: Page) {
  await page.addInitScript(() => {
    const shifts: unknown[] = [];
    Object.assign(window, { layoutShifts: shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
          sources: { node: Node | null }[];
        };
        if (shift.hadRecentInput) continue;
        shifts.push({
          value: shift.value,
          startTime: shift.startTime,
          sources: shift.sources.map(({ node }) =>
            node instanceof Element ? `${node.tagName.toLowerCase()}.${node.className}` : 'text',
          ),
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
}

/** Largest session window, as the CLS metric defines it: gaps under 1s, windows up to 5s. */
function cumulativeLayoutShift(shifts: Shift[]): number {
  let largest = 0;
  let current = 0;
  let windowStart = 0;
  let previous = 0;
  for (const shift of shifts) {
    const startsNewWindow =
      shift.startTime - previous > 1000 || shift.startTime - windowStart > 5000;
    if (startsNewWindow) {
      current = 0;
      windowStart = shift.startTime;
    }
    current += shift.value;
    previous = shift.startTime;
    largest = Math.max(largest, current);
  }
  return largest;
}

for (const viewport of viewports) {
  for (const route of routes) {
    test(`/${route} keeps CLS under ${clsBudget} on a ${viewport.name} first visit`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });
      try {
        const page = await context.newPage();
        await page.route(/\.woff2(\?|$)/, async (fontRoute) => {
          await new Promise((resolve) => setTimeout(resolve, fontDelayMs));
          await fontRoute.continue();
        });
        await page.route(/^https:/, async (remoteRoute) => {
          if (remoteRoute.request().resourceType() !== 'image') return remoteRoute.fallback();
          await new Promise((resolve) => setTimeout(resolve, fontDelayMs));
          await remoteRoute.fulfill({ contentType: 'image/svg+xml', body: remoteCover });
        });
        await recordLayoutShifts(page);
        await page.goto(`./${route}`);
        await page.evaluate(() => document.fonts.ready);

        // Scroll the way a reader does, so late images and reveals count too.
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y <= height; y += viewport.height / 2) {
          await page.mouse.wheel(0, viewport.height / 2);
          await page.waitForTimeout(100);
        }
        await page.waitForTimeout(500);

        const shifts: Shift[] = await page.evaluate(() => Reflect.get(window, 'layoutShifts'));
        const cls = cumulativeLayoutShift(shifts);
        expect(cls, `layout shifts: ${JSON.stringify(shifts)}`).toBeLessThanOrEqual(clsBudget);
      } finally {
        await context.close();
      }
    });
  }
}

// Bug: production recorded 0.16 to 0.5 CLS on /about/ and /system/. Their own stylesheet arrived
// after the shared one, and measuring layout in between made Chrome count the restyle as a shift.
for (const route of routes) {
  test(`/${route} does not shift when layout is measured before styles arrive`, async ({
    page,
  }) => {
    await page.route('**/*.css', async (cssRoute) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await cssRoute.continue();
    });
    await page.route(/^https:/, (remoteRoute) => remoteRoute.abort());
    await recordLayoutShifts(page);
    await page.addInitScript(() => {
      setInterval(() => document.elementFromPoint(400, 400), 50);
    });
    await page.goto(`./${route}`);
    await page.waitForTimeout(300);

    const shifts: Shift[] = await page.evaluate(() => Reflect.get(window, 'layoutShifts'));
    const cls = cumulativeLayoutShift(shifts);
    expect(cls, `layout shifts: ${JSON.stringify(shifts)}`).toBeLessThanOrEqual(clsBudget);
  });
}
