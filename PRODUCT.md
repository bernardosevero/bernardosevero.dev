# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** recruiters and hiring managers screening Bernardo Severo for a product or full-stack engineering role. They have little time and need his work, judgment, technologies, and how to reach him.
- **Secondary:** fellow engineers who read the journal, projects, and reading list.
- **Also served:** visitors' AI agents, through the read-only MCP server.

## Product Purpose

A personal portfolio for Bernardo Severo, a product engineer from Brazil. It presents his experience, projects, writing, and reading so a visitor can judge his fit and get in touch.

A visit succeeds when the visitor:

- understands how he thinks, from a project, post, or CV role;
- remembers him as distinctive;
- enjoys the visit: a captivating UI and UX that sparks joy;
- reaches out through LinkedIn.

## Positioning

A portfolio a visitor can also query through their own AI agent: a read-only MCP server serves the same published facts as the site.

## Operating Context

- **Routes:** Home (dialogue and notice board), CV (`/about/`) with a PDF download, Projects, Blog (`/posts/`), Reading Codex (`/reading/`), the MCP guide (`/mcp/`), and the live design system (`/system/`).
- **Content:** editorial content lives in `src/content/` as Markdown and JSON. Books sync one way from Notion.
- **Agents:** the MCP Worker reads a static snapshot at `/api/v1/`.

## Capabilities and Constraints

- Static Astro site with strict TypeScript and vanilla CSS. No server runtime except the read-only MCP Worker in `mcp/`.
- Deployed to Cloudflare Pages at `https://bernardosevero.dev/`. It must also work under the `/bernardosevero.dev/` base path.
- Core reading and navigation work without JavaScript.
- English UI and content. A Portuguese locale is proposed in issue #5 and not decided.
- Contact is through LinkedIn and GitHub profile links. No email address is published.

## Brand Commitments

- **Evidence over flair:** professional evidence and readable semantic HTML outrank theme or decoration whenever they conflict.
- **Agent-readable:** the MCP server and the `/api/v1/` snapshot are part of the product, not an experiment.
- **Voice:** precise and warm, without inflated claims or excessive jokes.
- The current cozy medieval RPG presentation is the incumbent style, not a binding commitment.

## Evidence on Hand

- CV facts in `src/content/pages/about.md`: SAP Concur (2022–present) and TAG Livros roles, with metrics such as ~3 hours cut from average case-resolution time and ~50% web-performance gains.
- Projects in `src/content/projects/`, posts in `src/content/posts/`, and books in `src/content/books.json` with reviews in `src/content/book-reviews/`.
- A printable CV: Save as PDF on `/about/` prints the page as a conventional CV through `src/styles/cv-print.css`.
- There are no testimonials, client logos, press, or customer quotes. Future work must not invent them, or any employer, metric, date, or outcome.

## Product Principles

1. Let a recruiter grasp role, strengths, and evidence within the first screen.
2. Show judgment, not only results: say why a decision was made.
3. Publish only verified facts, the same ones for people and for agents.
4. Spark joy and be memorable, without making the evidence harder to read.
5. Keep reading fast, accessible, and independent of JavaScript.

## Accessibility & Inclusion

WCAG 2.1 AA as the floor: visible keyboard focus, text contrast of at least 4.5:1, touch targets of at least 44px, and a logical heading order. Automated axe and design-consistency tests enforce this.
