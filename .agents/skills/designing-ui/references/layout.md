# Layout

## Home

`/` is the village scene, `HomeDialogue.astro`, and the notice board.

- The first screen fills the viewport below the navigation with `min-height`, never `height` or `overflow: hidden`, so taller content scrolls. `--home-chrome` holds the measured navigation height; re-measure it when the navigation changes height.
- The dialogue is server-rendered and complete. `src/scripts/home-dialogue.ts` types an `aria-hidden` copy over the real text, keeps the choices' space while hiding them, and finishes by itself 1.2 seconds after typing starts, or sooner for short text, (`src/utils/typing.ts`), or earlier on Skip, any key, or any click. No timer runs after completion; missing markup throws before enhancing.
- Choices are real links, at least 44px tall on phones; text and touch targets never shrink further.
- Motion animates only `transform` and `opacity`. Decoration is `aria-hidden` and ignores pointer events. Under reduced motion nothing moves, the decorative layer hides, and the dialogue shows in full with no Skip button.
- The notice board reads its notes through the pure selectors in `src/utils/home-previews.ts`. An empty source shows a short honest line instead of disappearing. Notes drop in when the board enters the viewport; without JavaScript or with reduced motion they are simply visible.

## CV page

`/about/` renders `src/layouts/CvSheet.astro` with styles in `src/styles/cv.css`. The name is the only `h1` and sits on one line beside the portrait, with the CV button and profile links on a row beneath it. Every profile link uses the labelled `social-link` variant. Each company name and logo links to its `url` in a new tab. The header's only MCP entry is Ask AI; the `McpConnect` ribbon closes the sheet after Side projects. One reading column at every width holds Summary, Experience, Skills, Education, and Side projects, so the first role shows in the first desktop screen; prose fills the sheet in one column of about 100 characters a line at most: the Summary and role highlights share one size and a 44em measure, the one-sentence company description may span the sheet, and Side projects run in columns where they fit. Save as PDF matches the profile links in face, size, and height; its green marks it primary. Skills is a keyword index: group labels beside soft chips, stacked at `<= 520px`. No self-rated stats or tool list. `Emphasis.astro` turns `**bold**` into `<strong>` without `set:html`. Side projects follow the Projects order, leave out projects whose `cvRole` names a CV company (the build fails on an unknown company), and link titles only to verified hosts. Save as PDF prints the same content as a conventional CV through `src/styles/cv-print.css`: one plain sans face at one size, black on white with blue links, centered name and addresses, ruled uppercase headings, skills and tech as comma lists, and the order Summary, Skills, Experience, Side projects, Education. It drops every image, icon, logo, and action, and the MCP ribbon. Keep it free of italics (extracted PDF text lost the spaces between italic words), and keep each role on one page.

## Shared page geometry

All content routes share `--page-width`, `--page-top-space`, and `--page-section-gap`. `BaseLayout` owns the navigation and `SiteFooter`; `portfolio.css` owns the backdrop and content shell. Do not add route-local menus, side rails, positioned navigation, compensating offsets, or overrides of backdrop opacity, timber thickness, or panel width. [The design contract](../SKILL.md#the-design-contract) enforces it.

## Responsive behavior

Preserve readable text and touch targets, stack panels when space runs out, keep controls in the viewport without scaling the scene, and let documents scroll. Scenery may crop; professional content may not.

Write queries in range syntax (`width <= 520px`) so ranges leave no fractional-pixel gaps. Reuse the existing values instead of inventing nearby ones, and prefer container queries for components sized by their parent:

| Query | Value | Role |
| --- | --- | --- |
| Viewport | `<= 520px` | Phone density: tighter padding, smaller headings and icons |
| Viewport | `<= 560px` | Shell gutters shrink; Home dialogue stacks |
| Viewport | `<= 760px` | `/system/` specimen grid |
| Viewport | `<= 838px`, `<= 520px`, `< 369px` | Home `--home-chrome` follows the navigation's 3×2, phone and 2×3 layouts |
| Viewport | `<= 1080px`, `<= 520px` | CV portrait narrows; on phones a 64px portrait sits beside the name, the eyebrow hides, actions take a full row, and skill rows stack |
| Viewport | `<= 900px` | MCP guide flow stacks; CV highlights stack, slightly larger |
| Viewport | `> 720px` | MCP client picker becomes a side column |
| Container | `<= 850px`, `<= 650px` | Reading Codex: three columns, then stacked panels |
| Container | `<= 760px`, `< 327px` | `SiteNavigation`: 3×2, then 2×3 |

Add a value only when content breaks between these, and record it here.
