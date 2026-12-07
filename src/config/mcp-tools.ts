// The MCP server's tool surface as the /mcp/ guide lists it. The site cannot import
// the Worker's tool modules (they need the mcp/ package's dependencies), so this is a
// copy: mcp/test/site-tools.test.ts fails when it drifts from `toolSummaries` in
// mcp/src/tools/index.ts. Edit the tool first, then mirror it here.

export interface McpToolSummary {
  name: string;
  title: string;
  description: string;
}

export const mcpToolSummaries: McpToolSummary[] = [
  {
    name: 'get_profile',
    title: "Bernardo Severo's profile",
    description:
      "Returns Bernardo Severo's professional profile: headline, summary, location, focus areas, work experience with highlights and technologies, education, skills, and public contact links. Call this first for questions about who he is, where he has worked, or how to reach him.",
  },
  {
    name: 'get_projects',
    title: "Bernardo Severo's projects",
    description:
      "Returns every project on Bernardo Severo's portfolio: title, summary, and links to the live app, course, or repository. Call this for questions about what he has built outside his jobs. Work history is in get_profile.",
  },
  {
    name: 'list_posts',
    title: 'Blog posts',
    description:
      "Lists Bernardo Severo's published blog posts, newest first, with slug, title, description, date, topics, and reading time, but not the text. Call this to find a post, then get_post with its slug to read it.",
  },
  {
    name: 'get_post',
    title: 'Read a blog post',
    description:
      "Returns one of Bernardo Severo's blog posts in full, as Markdown, with its metadata and canonical URL. Call list_posts first to get the slug.",
  },
  {
    name: 'get_reading_list',
    title: 'Reading list',
    description:
      "Lists the books on Bernardo Severo's shelves: what he is reading, has finished, or wants to read, with his rating where he gave one. Optionally filter by shelf. An empty list means that shelf has no books.",
  },
  {
    name: 'get_book_review',
    title: 'Read a book review',
    description:
      "Returns Bernardo Severo's review of one book in full, as Markdown in its original language (some are in Portuguese), with his rating and the canonical URL. Call get_reading_list first to find a book with a reviewUrl.",
  },
];
