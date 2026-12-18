# Layout

## Home

`/` is the village scene, `HomeDialogue.astro`, and the notice board.

- **First screen:** fills the viewport below the navigation with `min-height`, never `height` or `overflow: hidden`, so taller content scrolls. `--home-chrome` holds the measured navigation height; re-measure it when the navigation's height changes.
- **Dialogue:** server-rendered and complete. `src/scripts/home-dialogue.ts` types an `aria-hidden` copy over the real text and keeps the hidden choices' space.
  - Typing ends by itself 1.2 seconds after it starts, sooner for short text (`src/utils/typing.ts`), or on Skip, any key, or any click.
  - No timer runs after completion. Missing markup throws before enhancing.
- **Choices:** real links, at least 44px tall on phones. Text and touch targets never shrink further.
- **Motion:** only `transform` and `opacity`. Decoration is `aria-hidden` and ignores pointer events. Reduced motion: nothing moves, decoration hides, the dialogue shows in full with no Skip button.
- **Notice board:** notes come from the pure selectors in `src/utils/home-previews.ts`. An empty source shows a short honest line. Notes drop in when the board enters the viewport; without JavaScript or with reduced motion they are simply visible.

## CV page

`/about/` renders `src/layouts/CvSheet.astro`, styled by `src/styles/cv.css`.

Header:

- The name is the only `h1`, on one line beside the portrait. The CV button and profile links sit on a row beneath.
- Every profile link uses the labelled `social-link` variant.
- Save as PDF matches the profile links in face, size, and height; its green marks it primary.
- The only MCP entry is Ask AI.

Body:

- One reading column at every width: Summary, Experience, Skills, Education, Side projects. The first role shows in the first desktop screen.
- Lines run at most about 100 characters. The Summary and role highlights share one size and a 44em measure.
- The one-sentence company description may span the sheet. Side projects run in columns where they fit.
- Each company name and logo links to its `url` in a new tab.
- Skills is a keyword index: group labels beside soft chips, stacked at `<= 520px`. No self-rated stats or tool list.
- `Emphasis.astro` turns `**bold**` into `<strong>` without `set:html`.
- Side projects follow the Projects order and link titles only to verified hosts. They leave out projects whose `cvRole` names a CV company; an unknown company fails the build.
- The `McpConnect` ribbon closes the sheet, after Side projects.

Print (`src/styles/cv-print.css`), from Save as PDF:

- The same content as a conventional CV: one plain sans face at one size, black on white, blue links.
- Centered name and addresses, ruled uppercase headings, skills and tech as comma lists.
- Order: Summary, Skills, Experience, Side projects, Education.
- Drops every image, icon, logo, action, and the MCP ribbon.
- No italics: extracted PDF text lost the spaces between italic words.
- Each role stays on one page.

## Shared page geometry

- Every content route shares `--page-width`, `--page-top-space`, and `--page-section-gap`.
- `BaseLayout` owns the navigation and `SiteFooter`; `portfolio.css` owns the backdrop and content shell.
- Never add route-local menus, side rails, positioned navigation, or compensating offsets.
- Never override backdrop opacity, timber thickness, or panel width.
- [The design contract](../SKILL.md#the-design-contract) enforces this.

## Responsive behavior

- Keep text readable and touch targets full size. Stack panels when space runs out.
- Keep controls in the viewport without scaling the scene. Let documents scroll.
- Scenery may crop; professional content may not.
- Write queries in range syntax (`width <= 520px`), so ranges leave no fractional-pixel gaps.
- Reuse the values below; never invent nearby ones. Prefer container queries for components sized by their parent.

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
