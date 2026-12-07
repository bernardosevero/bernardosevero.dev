import type { McpServer } from './mcp';

// Setup instructions for each MCP client on the /mcp/ guide. Each entry follows that
// client's own documentation; check it there before changing a command or file shape.

export interface McpClientSnippet {
  /** What the snippet is, shown above it and read after "Copy", e.g. `Command`. */
  label: string;
  value: string;
  multiline: boolean;
}

export interface McpClientSetup {
  id: string;
  name: string;
  /** Plain-text steps, in order. */
  steps: string[];
  snippets: McpClientSnippet[];
}

function json(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

// Pinned so every launch runs the same reviewed release rather than whatever npm serves.
const mcpRemotePackage = 'mcp-remote@0.18.0';

function serverUrl(value: string): McpClientSnippet {
  return { label: 'Server URL', value, multiline: false };
}

function command(value: string): McpClientSnippet {
  return { label: 'Command', value, multiline: false };
}

function file(label: string, value: string): McpClientSnippet {
  return { label, value, multiline: true };
}

/**
 * Named clients in alphabetical order, so none is ranked above another, then the
 * generic fallback.
 */
export function mcpClientSetups({ name, endpoint }: McpServer): McpClientSetup[] {
  return [
    {
      id: 'chatgpt',
      name: 'ChatGPT',
      steps: [
        'Custom connectors depend on your ChatGPT plan and need developer mode, which you turn on in the advanced settings of Apps & Connectors.',
        'Create a connector, paste the server URL, and choose no authentication.',
      ],
      snippets: [serverUrl(endpoint)],
    },
    {
      id: 'claude',
      name: 'Claude (web and desktop apps)',
      steps: [
        'Open Customize, then Connectors, select Add, then Add custom connector.',
        'Paste the server URL, select Continue, set the sign-in method to No sign-in, and select Add.',
        'In a chat, turn the connector on from the + menu under Connectors.',
      ],
      snippets: [serverUrl(endpoint)],
    },
    {
      id: 'claude-code',
      name: 'Claude Code',
      steps: ['Run this in a terminal, then check the connection with /mcp inside Claude Code.'],
      snippets: [command(`claude mcp add --transport http ${name} ${endpoint}`)],
    },
    {
      id: 'codex',
      name: 'Codex',
      steps: ['Run this in a terminal, or add the table to ~/.codex/config.toml.'],
      snippets: [
        command(`codex mcp add ${name} --url ${endpoint}`),
        file('~/.codex/config.toml', `[mcp_servers.${name}]\nurl = "${endpoint}"`),
      ],
    },
    {
      id: 'cursor',
      name: 'Cursor',
      steps: [
        'Add the server to ~/.cursor/mcp.json for every project, or to .cursor/mcp.json in one project.',
      ],
      snippets: [file('mcp.json', json({ mcpServers: { [name]: { url: endpoint } } }))],
    },
    {
      id: 'gemini-cli',
      name: 'Gemini CLI',
      steps: ['Run this in a terminal, or add the entry to ~/.gemini/settings.json.'],
      snippets: [
        command(`gemini mcp add --transport http ${name} ${endpoint}`),
        file('settings.json', json({ mcpServers: { [name]: { httpUrl: endpoint } } })),
      ],
    },
    {
      id: 'opencode',
      name: 'OpenCode',
      steps: [
        'Run this in a terminal (add --global for every project), or add the entry to opencode.jsonc.',
      ],
      snippets: [
        command(`opencode mcp add ${name} --url ${endpoint}`),
        file(
          'opencode.jsonc',
          json({
            $schema: 'https://opencode.ai/config.json',
            mcp: { servers: { [name]: { type: 'remote', url: endpoint } } },
          }),
        ),
      ],
    },
    {
      id: 'vscode',
      name: 'VS Code',
      steps: [
        'Run Chat: Open Customizations, select MCP Servers, then Add Server.',
        `Choose HTTP, paste the server URL, and enter ${name} as the server ID. Or add the entry to .mcp.json at the workspace root.`,
      ],
      snippets: [
        file(
          '.mcp.json',
          json({ mcpServers: { [name]: { type: 'http', url: endpoint, tools: ['*'] } } }),
        ),
      ],
    },
    {
      id: 'windsurf',
      name: 'Windsurf',
      steps: ['Add the server to ~/.codeium/windsurf/mcp_config.json, then refresh the MCP list.'],
      snippets: [
        file('mcp_config.json', json({ mcpServers: { [name]: { serverUrl: endpoint } } })),
      ],
    },
    {
      id: 'other',
      name: 'Anything else',
      steps: [
        'A client that speaks Streamable HTTP needs only the server URL.',
        'A client that runs only local (stdio) servers can reach it through the mcp-remote bridge, which needs Node.js. npx downloads and runs that third-party package; the command pins one version.',
      ],
      snippets: [
        serverUrl(endpoint),
        command(`npx ${mcpRemotePackage} ${endpoint}`),
        file(
          'Client configuration',
          json({ mcpServers: { [name]: { command: 'npx', args: [mcpRemotePackage, endpoint] } } }),
        ),
      ],
    },
  ];
}
