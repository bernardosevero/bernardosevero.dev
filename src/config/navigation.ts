import { normalizeBasePath } from '../utils/paths';

export const navigationItems = [
  { id: 'about', label: 'Resume', path: 'about/' },
  { id: 'projects', label: 'Projects', path: 'projects/' },
  { id: 'posts', label: 'Blog', path: 'posts/' },
  { id: 'books', label: 'Books', path: 'reading/' },
  { id: 'mcp', label: 'MCP', path: 'mcp/' },
] as const;

export type NavigationItemId = (typeof navigationItems)[number]['id'];
export type NavigationItem = (typeof navigationItems)[number];

/** `home` is the site root, reached through the Home tile; `none` is a page outside the menu, like the 404. */
export type ActiveNavigationItem = NavigationItemId | 'home' | 'none';

export function getActiveNavigationItem(pathname: string, base: string): ActiveNavigationItem {
  const basePath = normalizeBasePath(base);
  const relativePath = pathname.startsWith(basePath)
    ? pathname.slice(basePath.length)
    : pathname.replace(/^\/+/, '');
  const activeItem = navigationItems.find((item) => relativePath.startsWith(item.path));
  if (activeItem) return activeItem.id;
  return relativePath === '' || relativePath === 'index.html' ? 'home' : 'none';
}

export function getNavigationItem(id: NavigationItemId): NavigationItem {
  const item = navigationItems.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown navigation item: ${id}`);
  return item;
}
