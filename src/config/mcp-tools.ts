// A JSON copy of the Worker's tool list: the site cannot import mcp/, and
// mcp/test/site-tools.test.ts fails when this copy drifts from it.
import toolsData from './mcp-tools.json' with { type: 'json' };

export interface McpToolSummary {
  name: string;
  title: string;
  description: string;
}

export const mcpToolSummaries: McpToolSummary[] = toolsData;
