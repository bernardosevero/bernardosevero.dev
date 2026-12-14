import { cp, mkdir, symlink } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, resolve } from 'node:path';
import process from 'node:process';

const run = promisify(execFile);
const siteEntries = ['src', 'public', 'astro.config.mjs', 'tsconfig.json', 'package.json'];

/** Copies the site into `root` so a test can change its configuration and build it alone. */
export async function copySite(
  root: string,
  include: (source: string) => boolean = () => true,
): Promise<void> {
  await mkdir(root, { recursive: true });
  for (const entry of siteEntries) {
    await cp(resolve(entry), join(root, entry), { recursive: true, filter: include });
  }
  await symlink(resolve('node_modules'), join(root, 'node_modules'), 'junction');
}

/**
 * Builds without analytics unless `env` supplies the PostHog settings. Every PostHog setting
 * starts empty, so the runner's own values (CI sets them for the real build) never leak in.
 */
export function buildSite(root: string, basePath: string, env: Record<string, string> = {}) {
  return run(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: root,
    env: {
      ...process.env,
      BASE_PATH: basePath,
      PUBLIC_POSTHOG_KEY: '',
      PUBLIC_POSTHOG_HOST: '',
      PUBLIC_POSTHOG_UI_HOST: '',
      ...env,
    },
    maxBuffer: 4 * 1024 * 1024,
  });
}
