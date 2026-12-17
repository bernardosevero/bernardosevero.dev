# Design system

The portfolio speaks a medieval pixel-art language: an RPG atmosphere with immediate professional clarity. Production CSS and components are the source of truth; the public `/system/` route is their live specimen sheet. This guide holds the rules and ownership that the code does not show.

## Vanilla CSS

The site uses vanilla CSS with Astro, no styling framework. The vocabulary is small and distinctive (timber, parchment, pixel corners, ornaments), Astro scopes component styles with no runtime cost, and tokens keep recurring choices consistent. The cost: CSS must be named and organized deliberately, and drift is caught by review and `/system/`. Revisit only with explicit user direction.

## Visual direction

Preserve hierarchy, density, timber, parchment, green actions, gold selection cues, and the village atmosphere. Avoid generic dashboards, terminal aesthetics, glassmorphism, and cyberpunk motifs. Raster assets may supply scenery, texture, and illustration; text, navigation, controls, lists, ratings, and statuses stay semantic HTML.

## CSS ownership

| Layer | Location | Owns |
| --- | --- | --- |
| Tokens | `src/styles/tokens.css` | Palette, font families, type scale, page spacing, frame geometry, shared effects |
| Foundations and primitives | `src/styles/global.css` | Reset, document defaults, focus, wood frames, parchment, RPG buttons, ornaments, `.prose`, reduced motion |
| Components | Component `<style>` | A reusable component's layout and variants |
| Routes | `src/styles/*.css` or route `<style>` | Page composition and responsive changes |

- `tokens.css` declares the layers `reset, tokens, base, components, utilities`. Component and route styles stay unlayered so they refine primitives without specificity contests. Add a layer only for a concrete conflict.
- Reuse tokens before adding values. Promote a value to a token when it is a reusable decision, not a coincidence. Spacing normally uses multiples of 4px.
- Prefer Grid and Flexbox; absolute positioning is for decoration and overlays. Document any `!important` (accessibility or third-party overrides only).
- Class names are kebab-case BEM. `npm run lint:css` (Stylelint) rejects raw font sizes; fix findings instead of disabling rules.

## Color

Roles are named in `tokens.css`: ink on parchment, wood for structure, green for actions, `--focus-ring` for focus (walnut on parchment, gold on wood and the green backdrop), gold for selection, ornament for quiet decoration. Gold is never body text. Green never carries state alone: every status also has text, shape, position, or an accessible label.

## Typography

| Token | Face | Use |
| --- | --- | --- |
| `--font-heading` | Tiny5 700 | Page and section titles, compact labels |
| `--font-body` | VT323 400 | Metadata, tags, badges, inline code, controls, navigation |
| `--font-text` | Alegreya 400, italic, 700 | Anything read as sentences, plus post and project names |

Sentences use the text face: prose, the CV summary and roles, project summaries, and, at 700, post and project titles (often sentence-length). Everything else stays pixel: navigation and Save as PDF in VT323, because Tiny5's M and V read as N and Y in short labels; decorative page titles, other names and headings (book titles, `h2` in prose), labels, stats, tags, dates, other buttons, and the short intro under each page title. Pixel type is thematic, not permission for cramped sizes.

Fonts are self-hosted from the Fontsource packages through Astro's fonts API in `astro.config.mjs`; licenses are in `public/licenses/`. Every face uses `font-display: optional`, so a late font never swaps in and moves text (see [web vitals](deployment.md#web-vitals)). `BaseLayout` preloads Tiny5, VT323, and regular and bold Alegreya so they rarely miss the first paint; bold carries post, project, and CV titles. Tiny5 replaced Pixelify Sans because its capitals keep C, B, G, and 5 apart at label sizes.

Every font size uses a `--text-*` token from `tokens.css`, in `rem` so text follows the visitor's font-size preference; geometry and pixel art stay in `px`. Fluid headings use two tokens as `clamp()` bounds. Add a step only when none works, and add it to the `/system/` type-scale specimen. Size label columns from content (`max-content`, `subgrid`), not a pixel width tuned to one font.

`.prose` in `global.css` is the only owner of long-form reading styles (posts and reviews): a `68ch` measure in the text face with pixel accents. Its descendant rules use `:where()` so routes can refine them; routes add only page composition.

## Components

Each component's file is its reference. These are the rules that are not obvious from it.

- **WoodFrame** is for primary RPG windows, not every card; nest frames rarely. Other dark-wood strips reuse `--surface-wood` and `--wood-bevel` instead of copying gradients.
- **`.rpg-button`** is the primary action. Navigation stays a link even when it shares the class; buttons are only for actions. Its focus ring shows independently of hover. Cream text keeps 4.5:1 on both ends of its gradient.
- **SiteNavigation** (`src/config/navigation.ts` lists the destinations) is the one menu, rendered by `BaseLayout` on every content route in normal flow, with real links and at most one current item: the Home tile on Home, nothing on unknown routes such as the 404. Its five sections are Resume, Projects, Blog, Books, and MCP; each section uses that one name everywhere. One layout reflows from a single row to a 3×2 grid, then 2×3 where `PROJECTS` no longer fits; links are 54px tall, or 44px on phones, where the frame thins and the current-item gem moves to the top edge so it never covers a letter. Its `preview` mode renders static spans for `/system/`.
- **Menu motion** answers the visitor and never runs by itself. On hover or keyboard focus the portrait nods with two sparkles, and each section raises its own `PixelIcon` prop; both need a hovering pointer and the single-row layout, so a prop never covers another label. Between pages the gem hops to the new section through a cross-document view transition above `520px`. The opt-in sits inline at the top of `BaseLayout`'s head, because Chromium drops the hop when it resolves styles before reading it. Only the gem is captured, so the new page paints at once and stays clickable; browsers without support navigate plainly. Phones and reduced motion get no menu motion. `tests/navigation-motion.spec.ts` covers these limits.
- **Reading Codex** (`ReadingCodex.astro`, `reading-codex.css`, `reading-codex.ts`) runs only on Reading. Without JavaScript every shelf and book is readable through fragment links. With it, one shelf and book show at a time, the Finished shelf opens first, and tabs take arrow, Home, and End keys; CSS paints that opening state before the script runs. Focus stays distinct from selection, and empty shelves never show stale details.
- **BookRating** shows an exact accessible value; a missing rating says "Not rated", and zero is a valid rating. Never infer ratings or summaries.
- **ProjectCard** links only verified destinations (`src/utils/project-links.ts`) and stays readable without them. Its image comes from `resolveProjectImage` (`src/utils/project-images.ts`) and duplicates a listed link, so it is hidden from keyboard and assistive technology. Cards show no technology tags.
- **SiteFooter** ends every page with LinkedIn and GitHub from the CV's `links`, as text links at least 44px tall, then the author credit, "Made with ❤️ in 🇧🇷" (Windows shows the flag as the letters "BR"; that is accepted), and the Design system link that keeps `/system/` out of the menu. They are not marked `data-professional-profile`, so structured data keeps one profile set.
- **ChapterBar** renders on posts with at least two `##` sections. Segment sizes come from build-time word counts, so it causes no layout shift. Without JavaScript it is a working `<details>` list of heading links; if markup is missing the script throws before enhancing. It makes no live-region announcements, and its fill does not animate under reduced motion. Its UI strings are constants in the component.
- **Ornament** and decorative **PixelIcon** instances are hidden from assistive technology and never replace a heading or label. Icon-only controls need an accessible name and a visible tooltip or label. The AWS mark is a cloud, not the official logo.
- **`.text-link`** is the link for running text outside `.prose`; **`.parchment-card`** is the light panel for rows and cards inside a parchment frame. Native `summary` elements share the focus ring. Standalone text links reach 44px with `.tap-target`, which pads the hit area without moving the layout.
- **CvPrintButton** is Save as PDF. On the resume it is a button that calls the browser's print dialog, hidden until its script runs; elsewhere it links to `/about/#print`, which opens the dialog there. See [content](content.md) for the print styles.
- **CopyCode** keeps whitespace that belongs to the value, selects the whole value in one click without JavaScript, and shows its Copy button only where the Clipboard API exists. Its status region announces each copy, and a failure says to select the text. Copy controls are hidden in print.
- **McpConnect** and the CV ribbon render only while `advertiseMcpServer` (`src/config/mcp.ts`) is true; `/system/` always shows a placeholder address. Both hide in print. See the [MCP guide](mcp.md).
- **MCP guide** (`/mcp/`) picks a client with native radios; CSS `:has()` shows the chosen setup, so it works without JavaScript. Print shows every setup.
- **CompanyTile** is decorative beside a company name; it is labelled only where it stands alone (the Home board).
- **Tags and topic filters:** `.tag-list` and `.status-badge` are real lists and text in the body pixel face. `.topic-filter` buttons use `aria-pressed`; without JavaScript they are hidden and every post shows.

## Home

`/` is the village scene, `HomeDialogue.astro`, and the notice board.

- The first screen fills the viewport below the navigation with `min-height`, never `height` or `overflow: hidden`, so taller content scrolls. `--home-chrome` holds the measured navigation height; re-measure it when the navigation changes height.
- The dialogue is server-rendered and complete. `src/scripts/home-dialogue.ts` types an `aria-hidden` copy over the real text, keeps the choices' space while hiding them, and finishes by itself 1.2 seconds after typing starts, or sooner for short text, (`src/utils/typing.ts`), or earlier on Skip, any key, or any click. No timer runs after completion; missing markup throws before enhancing.
- Choices are real links, at least 44px tall on phones; text and touch targets never shrink further.
- Motion animates only `transform` and `opacity`. Decoration is `aria-hidden` and ignores pointer events. Under reduced motion nothing moves, the decorative layer hides, and the dialogue shows in full with no Skip button.
- The notice board reads its notes through the pure selectors in `src/utils/home-previews.ts`. An empty source shows a short honest line instead of disappearing. Notes drop in when the board enters the viewport; without JavaScript or with reduced motion they are simply visible.

## CV page

`/about/` renders `src/layouts/CvSheet.astro` with styles in `src/styles/cv.css`. The name is the only `h1` and sits on one line beside the portrait, with the CV button and profile links on a row beneath it. Every profile link uses the labelled `social-link` variant. Each company name and logo links to its `url` in a new tab. The header's only MCP entry is Ask AI; the `McpConnect` ribbon closes the sheet after Side projects. One reading column at every width holds Summary, Experience, Skills, Education, and Side projects, so the first role shows in the first desktop screen; prose fills the sheet in one column of about 100 characters a line at most: the Summary and role highlights share one size and a 44em measure, the one-sentence company description may span the sheet, and Side projects run in columns where they fit. Save as PDF matches the profile links in face, size, and height; its green marks it primary. Skills is a keyword index: group labels beside soft chips, stacked at `<= 520px`. No self-rated stats or tool list. `Emphasis.astro` turns `**bold**` into `<strong>` without `set:html`. Side projects follow the Projects order, leave out projects whose `cvRole` names a CV company (the build fails on an unknown company), and link titles only to verified hosts. Save as PDF prints the same content as a conventional CV through `src/styles/cv-print.css`: one plain sans face at one size, black on white with blue links, centered name and addresses, ruled uppercase headings, skills and tech as comma lists, and the order Summary, Skills, Experience, Side projects, Education. It drops every image, icon, logo, and action, and the MCP ribbon. Keep it free of italics (extracted PDF text lost the spaces between italic words), and keep each role on one page.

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

## Accessibility

Target WCAG 2.2 AA; axe checks supplement manual review.

- Links navigate, buttons act; both have accessible names and visible focus. Never remove a focus indicator without a replacement, and never carry state by color alone. Keep focus distinct from selection.
- Keep the `BaseLayout` skip link and its `#main-content` target.
- Label form controls visibly and connect help and error text.
- A modal moves focus in, traps it, closes on Escape, and returns focus to its trigger. Prefer the native dialog.
- Hide decoration from assistive technology; give informative images real alt text.
- Check changed controls in forced colors, at 200% zoom, and with reduced motion.

## Visual verification

For visual changes, inspect before and after screenshots of affected routes at phone and desktop widths; shared-layout changes need 320, 390, 760, 1024, and 1586px, including `/system/`. Check overflow, wrapping, console errors, keyboard order, focus, and reduced motion; record motion changes. A passing build does not prove visual fidelity. Report differences and unavailable checks, and never commit captures.

## Maintaining `/system/`

`/system/` imports real production components as small specimens and reads computed CSS variables; it never keeps a copied palette or recreated button, embeds a full page, or loads an editorial collection. Specimen layout CSS targets direct specimen children only, never a component's internals. Content pages rely on the shared navigation and render no return links; `/system/` keeps its working return link as a specimen. When a shared component, variant, token, or interaction state changes, update its live specimen and, if ownership or a rule changed, this guide. Route-only composition needs no specimen.

## Shared page geometry

All content routes share `--page-width`, `--page-top-space`, and `--page-section-gap`. `BaseLayout` owns the navigation and `SiteFooter`; `portfolio.css` owns the backdrop and content shell. Do not add route-local menus, side rails, positioned navigation, compensating offsets, or overrides of backdrop opacity, timber thickness, or panel width.

`tests/design-consistency.spec.ts` enforces this geometry, the materials, navigation, and specimen isolation at the regression widths. Extend it for new routes and shared primitives; never weaken it to accept drift. Intentional contract changes need user direction and matching documentation.
