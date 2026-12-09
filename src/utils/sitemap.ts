import { isoCalendarDate } from './format';

export interface SitemapEntry {
  url: URL;
  lastmod?: Date;
}

const xmlEscapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => xmlEscapes[character] ?? character);
}

function renderEntry({ url, lastmod }: SitemapEntry): string {
  const lastmodTag = lastmod ? `<lastmod>${isoCalendarDate(lastmod)}</lastmod>` : '';
  return `  <url><loc>${escapeXml(url.href)}</loc>${lastmodTag}</url>`;
}

export function renderSitemap(entries: readonly SitemapEntry[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(renderEntry),
    '</urlset>',
    '',
  ].join('\n');
}

export function renderRobots(sitemapUrl: URL): string {
  return ['User-agent: *', 'Allow: /', '', `Sitemap: ${sitemapUrl.href}`, ''].join('\n');
}
