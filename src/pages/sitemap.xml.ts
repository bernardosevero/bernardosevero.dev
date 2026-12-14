import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { advertiseMcpServer, mcpGuide } from '../config/mcp';
import { navigationItems } from '../config/navigation';
import { publishedReviews } from '../utils/book-reviews';
import { isVisibleContent } from '../utils/content';
import { basePath } from '../utils/paths';
import { renderSitemap, type SitemapEntry } from '../utils/sitemap';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('Set `site` in astro.config.mjs: the sitemap needs absolute URLs.');
  const pageUrl = (path: string) => new URL(`${basePath}${path}`, site);

  const [posts, books, reviews] = await Promise.all([
    getCollection('posts', isVisibleContent),
    getCollection('books'),
    getCollection('bookReviews'),
  ]);

  // The MCP guide only shows an offline notice while the server is not advertised.
  // The design system left the menu for the footer but stays indexable.
  const sectionPaths = [
    '',
    ...navigationItems
      .map(({ path }) => path)
      .filter((path) => path !== mcpGuide.path || advertiseMcpServer),
    'system/',
  ];

  const entries: SitemapEntry[] = [
    ...sectionPaths.map((path) => ({ url: pageUrl(path) })),
    ...posts.map((post) => ({
      url: pageUrl(`posts/${post.id}/`),
      lastmod: post.data.updatedAt ?? post.data.publishedAt,
    })),
    ...publishedReviews(books, reviews).map(({ review }) => ({
      url: pageUrl(`reading/${review.id}/`),
    })),
  ];

  return new Response(renderSitemap(entries), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
