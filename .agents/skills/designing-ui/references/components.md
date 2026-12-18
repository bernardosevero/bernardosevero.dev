# Components

Each component's file is its reference. This page lists only the rules the file does not show.

## Frames and controls

- **WoodFrame:** primary RPG windows only, not every card. Nest rarely. Other wood strips reuse `--surface-wood` and `--wood-bevel`.
- **`.rpg-button`:** the primary action. Buttons act; navigation stays a link, even with this class. Focus ring shows without hover. Cream text keeps 4.5:1 across the gradient.
- **`.text-link`:** links in running text outside `.prose`. Standalone links reach 44px with `.tap-target`, which pads without moving layout.
- **`.parchment-card`:** the light panel for rows and cards inside a parchment frame.
- **`summary`:** shares the focus ring.

## Navigation

**SiteNavigation** is the one menu. `src/config/navigation.ts` lists its sections.

- `BaseLayout` renders it on every content route, in normal flow, with real links.
- At most one current item: the Home tile on Home, none on unknown routes such as the 404.
- Five sections: Resume, Projects, Blog, Books, MCP. Each name is the same everywhere.
- Reflows from one row to 3×2, then 2×3 where `PROJECTS` no longer fits.
- Links are 54px tall; 44px on phones, where the frame thins and the gem moves to the top edge.
- `preview` mode renders static spans for `/system/`.

**Menu motion** answers the visitor; it never runs by itself. `tests/navigation-motion.spec.ts` covers its limits.

- Hover or keyboard focus: the portrait nods with two sparkles, and the section raises its `PixelIcon` prop.
- Both need a hovering pointer and the single-row layout, so a prop never covers a label.
- Between pages, the gem hops through a cross-document view transition, above `520px` only.
- The opt-in sits inline at the top of `BaseLayout`'s head: Chromium drops the hop if it resolves styles first.
- Only the gem is captured, so the new page paints at once and stays clickable.
- No support: plain navigation. Phones and reduced motion: no menu motion.

## Content

- **Reading Codex** (`ReadingCodex.astro`, `reading-codex.css`, `reading-codex.ts`), Reading only:
  - Without JavaScript, every shelf and book is reachable through fragment links.
  - With it, one shelf and book show at a time, Finished first. CSS paints that state before the script runs.
  - Tabs take arrow, Home, and End keys. Focus stays distinct from selection.
  - Empty shelves never show stale details.
- **BookRating:** an exact accessible value. Missing says "Not rated"; zero is valid. Never infer ratings or summaries.
- **ProjectCard:** links only verified destinations (`src/utils/project-links.ts`) and reads fine without them. Its image (`resolveProjectImage` in `src/utils/project-images.ts`) repeats a listed link, so it is hidden from keyboard and assistive technology. No technology tags.
- **ChapterBar**, on posts with two or more `##` sections:
  - Segment sizes come from build-time word counts, so no layout shift.
  - Without JavaScript, a working `<details>` list of heading links. Missing markup throws before enhancing.
  - No live-region announcements. The fill does not animate under reduced motion.
  - UI strings are constants in the component.
- **Tags and topic filters:** `.tag-list` and `.status-badge` are real lists and text, in the body pixel face. `.topic-filter` buttons use `aria-pressed`; without JavaScript they hide and every post shows.

## Footer, CV, and MCP

- **SiteFooter**, on every page:
  - LinkedIn and GitHub from the CV's `links`, as text links at least 44px tall.
  - Then the credit "Made with ❤️ in 🇧🇷". Windows shows the flag as "BR"; accepted.
  - Then the Design system link, which keeps `/system/` out of the menu.
  - Not marked `data-professional-profile`, so structured data keeps one profile set.
- **CvPrintButton** (Save as PDF): on the resume, a button that opens the print dialog, hidden until its script runs. Elsewhere, a link to `/about/#print`. Print styles: [`editing-content`](../../editing-content/SKILL.md#pages).
- **CopyCode:**
  - Keeps whitespace that belongs to the value. One click selects the whole value, without JavaScript.
  - The Copy button shows only where the Clipboard API exists.
  - A status region announces each copy; a failure says to select the text. Hidden in print.
- **McpConnect** and the CV ribbon render only while `advertiseMcpServer` (`src/config/mcp.ts`) is true. `/system/` always shows a placeholder address. Both hide in print. See the [MCP guide](../../../../docs/mcp.md).
- **MCP guide** (`/mcp/`): native radios pick a client; CSS `:has()` shows its setup, so no JavaScript is needed. Print shows every setup.
- **CompanyTile:** decorative beside a company name. Labelled only where it stands alone (the Home board).

## Decoration

- **Ornament** and decorative **PixelIcon** are hidden from assistive technology. They never replace a heading or label.
- Icon-only controls need an accessible name and a visible tooltip or label.
- The AWS mark is a cloud, not the official logo.
