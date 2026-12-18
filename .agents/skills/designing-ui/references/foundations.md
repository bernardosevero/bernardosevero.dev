# Foundations

## Vanilla CSS

The site uses vanilla CSS with Astro, no styling framework. The vocabulary is small and distinctive (timber, parchment, pixel corners, ornaments), Astro scopes component styles with no runtime cost, and tokens keep recurring choices consistent. The cost: CSS must be named and organized deliberately, and drift is caught by review and `/system/`. Revisit only with explicit user direction.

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

Fonts are self-hosted from the Fontsource packages through Astro's fonts API in `astro.config.mjs`; licenses are in `public/licenses/`. Every face uses `font-display: optional`, so a late font never swaps in and moves text (see [web vitals](../../verifying-changes/SKILL.md#web-vitals)). `BaseLayout` preloads Tiny5, VT323, and regular and bold Alegreya so they rarely miss the first paint; bold carries post, project, and CV titles. Tiny5 replaced Pixelify Sans because its capitals keep C, B, G, and 5 apart at label sizes.

Every font size uses a `--text-*` token from `tokens.css`, in `rem` so text follows the visitor's font-size preference; geometry and pixel art stay in `px`. Fluid headings use two tokens as `clamp()` bounds. Add a step only when none works, and add it to the `/system/` type-scale specimen. Size label columns from content (`max-content`, `subgrid`), not a pixel width tuned to one font.

`.prose` in `global.css` is the only owner of long-form reading styles (posts and reviews): a `68ch` measure in the text face with pixel accents. Its descendant rules use `:where()` so routes can refine them; routes add only page composition.

## Scenery

`public/images/village.webp` is the decorative backdrop: the supplied mockup, edited with an image model to remove every panel and control, so it holds no text or interface. Everything functional is rendered over it as HTML.
