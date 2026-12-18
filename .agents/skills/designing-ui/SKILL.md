---
name: designing-ui
description: Rules and checks for any change a visitor can see. Use before building or reviewing a change to `src/styles/`, `src/components/`, `src/layouts/`, a route's markup, motion, or `/system/`, and before reporting it done.
---

# Designing UI

The portfolio speaks a medieval pixel-art language: an RPG atmosphere with immediate professional clarity. Production CSS and components are the source of truth; the public `/system/` route is their live specimen sheet. This skill holds the rules the code does not show. Read only the references your change touches.

| Reference | Read when the change touches |
| --- | --- |
| [foundations.md](references/foundations.md) | Tokens, color, type, fonts, CSS layers, class names, or a new value |
| [components.md](references/components.md) | A shared component, its variants, or menu motion |
| [layout.md](references/layout.md) | Home, the CV page, shared page geometry, or a breakpoint |

## Visual direction

Preserve hierarchy, density, timber, parchment, green actions, gold selection cues, and the village atmosphere. Avoid generic dashboards, terminal aesthetics, glassmorphism, and cyberpunk motifs. Raster assets may supply scenery, texture, and illustration; text, navigation, controls, lists, ratings, and statuses stay semantic HTML.

## Accessibility

Target WCAG 2.2 AA. The axe checks cover WCAG 2.1 AA and supplement manual review.

- Links navigate, buttons act; both have accessible names and visible focus. Never remove a focus indicator without a replacement, and never carry state by color alone. Keep focus distinct from selection.
- Keep the `BaseLayout` skip link and its `#main-content` target.
- Label form controls visibly and connect help and error text.
- A modal moves focus in, traps it, closes on Escape, and returns focus to its trigger. Prefer the native dialog.
- Hide decoration from assistive technology; give informative images real alt text.
- Check changed controls in forced colors, at 200% zoom, and with reduced motion.

## Visual verification

For visual changes, inspect before and after screenshots of affected routes at phone and desktop widths; shared-layout changes need 320, 390, 760, 1024, and 1586px, including `/system/`. Check overflow, wrapping, console errors, keyboard order, focus, and reduced motion; record motion changes. A passing build does not prove visual fidelity. Report differences and unavailable checks, and never commit captures.

## Maintaining `/system/`

`/system/` imports real production components as small specimens and reads computed CSS variables; it never keeps a copied palette or recreated button, embeds a full page, or loads an editorial collection. Specimen layout CSS targets direct specimen children only, never a component's internals. Content pages rely on the shared navigation and render no return links; `/system/` keeps its working return link as a specimen. When a shared component, variant, token, or interaction state changes, update its live specimen and, if ownership or a rule changed, this skill. Route-only composition needs no specimen.

## The design contract

`tests/design-consistency.spec.ts` enforces shared geometry, materials, navigation, and specimen isolation at the regression widths. Extend it for new routes and shared primitives; never weaken it to accept drift. Changing the contract on purpose needs the owner's direction and a matching update to this skill.
