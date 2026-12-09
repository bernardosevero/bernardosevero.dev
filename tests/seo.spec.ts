import { test, expect, type Page } from '@playwright/test';
import process from 'node:process';
import { publishedReviews } from '../src/utils/book-reviews';
import { isoCalendarDate } from '../src/utils/format';
import { renderRobots, renderSitemap } from '../src/utils/sitemap';
import { serializeJsonLd } from '../src/utils/structured-data';

const basePath = `${(process.env.BASE_PATH || '/').replace(/\/+$/, '')}/`;
const samplePost = 'posts/building-my-portfolio-with-a-design-system-and-llms/';

const postPathPattern = /\/posts\/[^/]+\/$/;

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function jsonLd(page: Page): Promise<JsonObject[]> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.map((block) => {
    const data: unknown = JSON.parse(block);
    if (!isJsonObject(data)) throw new Error(`JSON-LD is not an object: ${block}`);
    return data;
  });
}

/** The href attributes of every element a selector matches. */
async function hrefs(page: Page, selector: string): Promise<string[]> {
  return page
    .locator(selector)
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The sitemap lists production URLs; the same path is served by the local preview. */
function localPath(sitemapUrl: string): string {
  return new URL(sitemapUrl).pathname;
}

async function sitemapUrls(page: Page): Promise<string[]> {
  const response = await page.request.get('sitemap.xml');
  expect(response.status()).toBe(200);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc ?? '');
}

// Cloudflare Pages falls back to the home page with a 200 when dist/ has no 404.html. The
// local preview cannot reproduce that fallback, so this guards that the page exists and is
// what an unknown path serves.
test('soft 404 bug: an unknown path returns a real 404 page, not the home page', async ({
  page,
}) => {
  const response = await page.goto('this-page-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Back to the village' })).toHaveAttribute(
    'href',
    basePath,
  );
});

test('robots.txt allows crawling and points to the absolute sitemap URL', async ({ page }) => {
  const response = await page.request.get('robots.txt');
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain('User-agent: *');
  expect(body).toMatch(
    new RegExp(`^Sitemap: https?://[^\\s]+${escapeRegExp(basePath)}sitemap\\.xml$`, 'm'),
  );
});

test('the sitemap lists every section and only published posts, each a live canonical page', async ({
  page,
}) => {
  const urls = await sitemapUrls(page);
  const paths = urls.map(localPath);

  for (const section of ['', 'about/', 'projects/', 'posts/', 'reading/']) {
    expect(paths).toContain(`${basePath}${section}`);
  }

  // The Blog index shows published posts only, so the sitemap must list exactly those.
  await page.goto('posts/');
  const postLinks = (await hrefs(page, 'main a[href*="/posts/"]'))
    .map((href) => new URL(href, page.url()).pathname)
    .filter((path) => postPathPattern.test(path));
  const sitemapPosts = paths.filter((path) => postPathPattern.test(path));
  expect(sitemapPosts.sort()).toEqual([...new Set(postLinks)].sort());

  for (const url of urls) {
    const response = await page.goto(localPath(url));
    expect(response?.status(), url).toBe(200);
    await expect(page.locator('link[rel="canonical"]'), url).toHaveAttribute('href', url);
  }
});

test('posts carry article metadata, a machine-readable date, and BlogPosting data', async ({
  page,
}) => {
  await page.goto(samplePost);
  const heading = await page.getByRole('heading', { level: 1 }).textContent();
  const datetime = await page.locator('.article-date time').getAttribute('datetime');
  expect(datetime).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  const published = await page
    .locator('meta[property="article:published_time"]')
    .getAttribute('content');
  expect(published).toBe(datetime);

  const [posting] = await jsonLd(page);
  expect(posting).toMatchObject({
    '@type': 'BlogPosting',
    headline: heading?.trim(),
    datePublished: datetime,
    author: { '@type': 'Person', '@id': expect.stringMatching(/#person$/) },
  });
});

test('home and CV describe the person with the profiles the CV links', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  const homeData = await jsonLd(page);
  expect(homeData.map((data) => data['@type'])).toEqual(['WebSite', 'Person']);
  const homePerson = homeData[1];

  await page.goto('about/');
  const [person] = await jsonLd(page);
  const profileLinks = await hrefs(page, '[data-professional-profile]');
  expect(person).toMatchObject({ '@type': 'Person', name: 'Bernardo Severo' });
  // Every page describes the same person, so their identifiers match.
  expect(person?.['@id']).toBe(homePerson?.['@id']);
  expect(person?.sameAs).toEqual(profileLinks);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(String(person?.name));
});

test('JSON-LD cannot close its script element early', () => {
  const serialized = serializeJsonLd({ headline: '</script><script>alert(1)</script>' });
  expect(serialized).not.toContain('<');
  expect(JSON.parse(serialized)).toEqual({ headline: '</script><script>alert(1)</script>' });
});

test('sitemap XML escapes URLs and writes calendar lastmod dates', () => {
  const xml = renderSitemap([
    { url: new URL('https://example.com/a?b=1&c=2'), lastmod: new Date('2026-09-21') },
    { url: new URL('https://example.com/') },
  ]);
  expect(xml).toContain(
    '<loc>https://example.com/a?b=1&amp;c=2</loc><lastmod>2026-09-21</lastmod>',
  );
  expect(xml).toContain('<url><loc>https://example.com/</loc></url>');
  expect(renderRobots(new URL('https://example.com/sitemap.xml'))).toContain(
    'Sitemap: https://example.com/sitemap.xml',
  );
  expect(isoCalendarDate(new Date('2026-09-29'))).toBe('2026-09-29');
});

test('review pages exist only for visible books with review text', () => {
  const books = [
    { id: 'visible', data: { draft: false } },
    { id: 'draft', data: { draft: true } },
    { id: 'empty', data: { draft: false } },
  ];
  const reviews = [
    { id: 'visible', body: 'A review.' },
    { id: 'draft', body: 'Hidden until published.' },
    { id: 'empty', body: '   ' },
  ];
  expect(publishedReviews(books, reviews).map(({ review }) => review.id)).toEqual(['visible']);
  expect(publishedReviews(books, [])).toEqual([]);
  expect(() => publishedReviews(books, [{ id: 'orphan', body: 'x' }])).toThrow(
    'Book review has no catalog entry: orphan',
  );
});
