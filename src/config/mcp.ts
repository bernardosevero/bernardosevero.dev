export interface McpServer {
  /** The short name visitors use for the server in their client's configuration. */
  name: string;
  endpoint: string;
}

export const mcpServer: McpServer = {
  name: 'bernardosevero',
  endpoint: 'https://mcp.bernardosevero.dev/mcp',
};

// Every promotion surface (the CV ribbon and contact link, and the Home dialogue
// choice) shows only while this is true. Set it to false if the Worker stops
// answering at the endpoint (docs/deployment.md#mcp-worker).
export const advertiseMcpServer: boolean = true;

/** The site's guide to the server, relative to the base path. */
export const mcpGuide = { label: 'MCP', path: 'mcp/' } as const;
