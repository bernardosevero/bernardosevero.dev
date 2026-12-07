import { describe, expect, it } from 'vitest';
import siteToolSummaries from '../../src/config/mcp-tools.json' with { type: 'json' };
import { toolSummaries } from '../src/tools';

// The site's /mcp/ guide keeps its own copy of the tool list because it cannot import
// the Worker's tool modules. This keeps that copy honest. It reads the JSON directly:
// the site's TypeScript wrapper would pull in the root tsconfig, which extends Astro's,
// and Astro is not installed when only the mcp/ package's dependencies are.
describe('site tool list', () => {
  it('matches the tools the Worker registers, in order', () => {
    expect(siteToolSummaries).toEqual(toolSummaries);
  });
});
