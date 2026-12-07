import { test, expect } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { mcpServer } from '../src/config/mcp';
import { buildSite, copySite } from './support/isolated-site';

const advertisedLine = 'export const advertiseMcpServer: boolean = true;';

// Bug: /mcp/ kept offering setup for a server that may be offline once the switch was off.
test('turning the MCP switch off hides every entry point and the guide setup', async ({}, testInfo) => {
  test.setTimeout(180_000);
  const root = testInfo.outputPath('site');
  await copySite(root);
  const configFile = join(root, 'src/config/mcp.ts');
  const config = await readFile(configFile, 'utf8');
  expect(config).toContain(advertisedLine);
  await writeFile(
    configFile,
    config.replace(advertisedLine, 'export const advertiseMcpServer: boolean = false;'),
  );

  await buildSite(root, '/');
  const page = (route: string) => readFile(join(root, 'dist', route, 'index.html'), 'utf8');

  const guide = await page('mcp');
  expect(guide).toContain('The MCP server is offline for now.');
  expect(guide).not.toContain(mcpServer.endpoint);
  expect(guide).not.toContain('Connect your agent');
  expect(await page('about')).not.toContain('Ask AI');
  expect(await page('about')).not.toContain(mcpServer.endpoint);
  expect(await page('.')).not.toContain('Ask your AI about me');
});
