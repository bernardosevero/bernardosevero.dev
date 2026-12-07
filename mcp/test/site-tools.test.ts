import { describe, expect, it } from 'vitest';
import { mcpToolSummaries } from '../../src/config/mcp-tools';
import { toolSummaries } from '../src/tools';

// The site's /mcp/ guide keeps its own copy of the tool list because it cannot import
// the Worker's tool modules. This keeps that copy honest.
describe('site tool list', () => {
  it('matches the tools the Worker registers, in order', () => {
    expect(mcpToolSummaries).toEqual(toolSummaries);
  });
});
