---
name: designing-ui
description: Rules and checks for any change a visitor can see. Use before building or reviewing a change to `src/styles/`, `src/components/`, `src/layouts/`, a route's markup, motion, or `/system/`, and before reporting it done.
---

# Designing UI

Medieval pixel-art RPG atmosphere, professional clarity first. Production CSS and components are the source of truth; `/system/` is their live specimen sheet. This skill holds only what the code does not show. Read the references your change touches:

| Reference | Read when the change touches |
| --- | --- |
| [foundations.md](references/foundations.md) | Tokens, color, type, fonts, CSS layers, class names, a new value |
| [components.md](references/components.md) | A shared component, its variants, menu motion |
| [layout.md](references/layout.md) | Home, the CV page, shared page geometry, a breakpoint |

## Who it is for

- **First:** recruiters and hiring managers with little time, screening for a product or full-stack engineering role. The first screen shows role, strengths, and evidence.
- **Second:** engineers who read the journal, projects, and reading list.
- **A visit succeeds when** the visitor understands how Bernardo thinks, remembers him, enjoys the visit, and reaches out on LinkedIn.
- Evidence and readability win over theme and decoration.

## Visual direction

The medieval RPG style is the current one, not a binding commitment. Replacing it needs the owner's direction.

- Keep: hierarchy, density, timber, parchment, green actions, gold selection, the village.
- Avoid: generic dashboards, terminal looks, glassmorphism, cyberpunk.
- Raster art is for scenery, texture, and illustration only. Text, navigation, controls, lists, ratings, and statuses stay semantic HTML.

## Accessibility

Target WCAG 2.2 AA. The axe checks cover 2.1 AA and supplement manual review.

- Links navigate, buttons act. Both need an accessible name and visible focus.
- Never remove a focus indicator without a replacement. Keep focus distinct from selection.
- Never carry state by color alone.
- Keep the `BaseLayout` skip link and its `#main-content` target.
- Label form controls visibly; connect help and error text.
- A modal moves focus in, traps it, closes on Escape, and returns focus to its trigger. Prefer the native dialog.
- Hide decoration from assistive technology. Informative images get real alt text.
- Check changed controls in forced colors, at 200% zoom, and with reduced motion.

## Visual verification

- Compare before and after screenshots of affected routes at phone and desktop widths.
- Shared-layout changes: 320, 390, 760, 1024, and 1586px, `/system/` included.
- Check overflow, wrapping, console errors, keyboard order, focus, and reduced motion. Record motion changes.
- Report differences and checks you could not run.
- Never commit captures.

## Maintaining `/system/`

- It imports real components as small specimens and reads computed CSS variables.
- It never copies a palette, recreates a button, embeds a full page, or loads an editorial collection.
- Specimen layout CSS targets direct specimen children only, never a component's internals.
- Content pages render no return links; `/system/` keeps its return link as a specimen.
- When a shared component, variant, token, or interaction state changes, update its specimen. Update this skill too if ownership or a rule changed.
- Route-only composition needs no specimen.

## The design contract

`tests/design-consistency.spec.ts` enforces shared geometry, materials, navigation, and specimen isolation at the regression widths.

- Extend it for new routes and shared primitives.
- Never weaken it to accept drift.
- Changing it on purpose needs the owner's direction and a matching update here.
