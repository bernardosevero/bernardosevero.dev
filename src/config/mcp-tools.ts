// The MCP server's tool surface as the /mcp/ guide lists it. The site cannot import
// the Worker's tool modules (they need the mcp/ package's dependencies), so
// mcp-tools.json is a copy: mcp/test/site-tools.test.ts fails when it drifts from
// `toolSummaries` in mcp/src/tools/index.ts. Edit the tool first, then mirror it there.
// The copy is JSON so the mcp/ tests can import it without the site's dependencies.
import toolsData from './mcp-tools.json' with { type: 'json' };

export interface McpToolSummary {
  name: string;
  title: string;
  description: string;
}

function isMcpToolSummary(value: unknown): value is McpToolSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return (
    'name' in value &&
    typeof value.name === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'description' in value &&
    typeof value.description === 'string'
  );
}

function parseToolSummaries(value: unknown): McpToolSummary[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('src/config/mcp-tools.json must be a non-empty array of tools.');
  }
  return value.map((entry: unknown, index) => {
    if (!isMcpToolSummary(entry)) {
      throw new Error(
        `src/config/mcp-tools.json entry ${index} needs a string name, title, and description.`,
      );
    }
    return { name: entry.name, title: entry.title, description: entry.description };
  });
}

export const mcpToolSummaries: McpToolSummary[] = parseToolSummaries(toolsData);
