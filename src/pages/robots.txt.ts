import type { APIRoute } from 'astro';
import { basePath } from '../utils/paths';
import { renderRobots } from '../utils/sitemap';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Set `site` in astro.config.mjs: robots.txt needs the sitemap URL.');
  return new Response(renderRobots(new URL(`${basePath}sitemap.xml`, site)), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
