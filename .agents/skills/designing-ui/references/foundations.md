# Foundations

## Vanilla CSS

Vanilla CSS with Astro, no styling framework. Revisit only with the owner's direction.

- Why: the vocabulary is small (timber, parchment, pixel corners, ornaments), Astro scopes component styles at no runtime cost, and tokens keep choices consistent.
- Cost: CSS needs deliberate names and structure. Review and `/system/` catch drift.

## CSS ownership

| Layer | Location | Owns |
| --- | --- | --- |
| Tokens | `src/styles/tokens.css` | Palette, font families, type scale, page spacing, frame geometry, shared effects |
| Foundations and primitives | `src/styles/global.css` | Reset, document defaults, focus, wood frames, parchment, RPG buttons, ornaments, `.prose`, reduced motion |
| Components | Component `<style>` | A reusable component's layout and variants |
| Routes | `src/styles/*.css` or route `<style>` | Page composition and responsive changes |

- `tokens.css` declares the layers `reset, tokens, base, components, utilities`. Component and route styles stay unlayered, so they refine primitives without specificity fights. Add a layer only for a real conflict.
- Reuse a token before adding a value. Promote a value to a token when it is a reusable decision, not a coincidence.
- Spacing uses multiples of 4px.
- Prefer Grid and Flexbox. Absolute positioning is for decoration and overlays.
- `!important` only for accessibility or third-party overrides, with a comment.
- Class names are kebab-case BEM.
- `npm run lint:css` rejects raw font sizes. Fix findings; never disable the rule.

## Color

Roles live in `tokens.css`:

- Ink on parchment; wood for structure; ornament for quiet decoration.
- Green for actions. Green never carries state alone: add text, shape, position, or an accessible label.
- Gold for selection. Gold is never body text.
- `--focus-ring`: walnut on parchment, gold on wood and the green backdrop.

## Typography

| Token | Face | Use |
| --- | --- | --- |
| `--font-heading` | Tiny5 700 | Page and section titles, compact labels |
| `--font-body` | VT323 400 | Metadata, tags, badges, inline code, controls, navigation |
| `--font-text` | Alegreya 400, italic, 700 | Anything read as sentences, plus post and project names |

- **Text face:** prose, CV summary and roles, project summaries. At 700: post and project titles, often sentence-length.
- **Pixel faces:** everything else. Decorative page titles, other names and headings (book titles, `h2` in prose), labels, stats, tags, dates, buttons, the intro under each page title.
- **VT323 for navigation and Save as PDF:** Tiny5's M and V read as N and Y in short labels.
- Pixel type is thematic, not permission for cramped sizes.

Fonts:

- Self-hosted from Fontsource through Astro's fonts API in `astro.config.mjs`. Licenses in `public/licenses/`.
- Every face uses `font-display: optional`, so a late font never shifts text ([web vitals](../../verifying-changes/SKILL.md#web-vitals)).
- `BaseLayout` preloads Tiny5, VT323, and regular and bold Alegreya. Bold carries post, project, and CV titles.
- Tiny5 replaced Pixelify Sans: its capitals keep C, B, G, and 5 apart at label sizes.

Sizes:

- Every font size is a `--text-*` token in `rem`, so text follows the visitor's preference. Geometry and pixel art stay in `px`.
- Fluid headings use two tokens as `clamp()` bounds.
- Add a step only when none fits, and add it to the `/system/` type-scale specimen.
- Size label columns from content (`max-content`, `subgrid`), never a pixel width tuned to one font.

`.prose` in `global.css` alone owns long-form reading (posts and reviews): a `68ch` measure in the text face, with pixel accents. Its descendant rules use `:where()` so routes can refine them. Routes add only page composition.

## Scenery

`public/images/village.webp` is the decorative backdrop: the supplied mockup, with every panel and control removed by an image model. It holds no text or interface; everything functional is HTML on top.
