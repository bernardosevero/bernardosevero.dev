export interface McpServer {
  /** The short name visitors use for the server in their client's configuration. */
  name: string;
  endpoint: string;
}

export const mcpServer: McpServer = {
  name: 'bernardosevero',
  endpoint: 'https://mcp.bernardosevero.dev/mcp',
};

// The CV page advertises the server only while this is true. Set it to false
// if the Worker stops answering at the endpoint (docs/deployment.md#mcp-worker).
export const advertiseMcpServer: boolean = true;
