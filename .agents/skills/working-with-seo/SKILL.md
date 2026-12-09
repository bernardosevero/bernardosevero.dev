---
name: working-with-seo
description: Keeps search metadata, crawl files, and structured data correct. Use when adding or editing content in `src/content/` (posts, projects, books, reviews, Home, CV); adding, renaming, or removing a route in `src/pages/`; editing `<head>` metadata, layouts, headings, images, or internal links; changing `robots.txt`, the sitemap, JSON-LD, `public/_redirects`, or base-path handling; or when asked to improve SEO, meta tags, or structured data.
---

# Working with SEO

`tests/seo.spec.ts` enforces the rules a check can see; this skill covers the judgment around them.

## What the tests enforce

The spec fails when:

- an unknown path stops returning the `404` page, or that page loses `noindex`;
- `robots.txt` or `sitemap.xml` breaks, a sitemap URL does not load, or its canonical differs from the URL listed;
- the sitemap's posts differ from the Blog index, so a draft leaked in or a published post is missing;
- a sitemap page repeats another's title or description, has no description, has other than one `h1`, or skips a heading level;
- an image on a sitemap page lacks an `alt` attribute or a pixel `width` and `height`;
- a post loses `og:type="article"`, its `<time datetime>`, or `BlogPosting` data, or Home and the CV lose `Person` data.

The checks reach only pages in the sitemap, so a page missing from it is also missing from them.

## Judgment calls

1. **Titles and descriptions.** A description says what the page offers in one factual sentence of 100–160 characters (the section pages are tested for it), with no claim the content does not support. Titles follow `Page — Bernardo Severo`; Home and the CV lead with the name instead. Search results cut a full `<title>` near 60 characters, suffix included, so a long post title puts its point first.
2. **A new or renamed route.** Check that [the sitemap](../../../docs/architecture.md#routes) covers it; if not, add it to `src/pages/sitemap.xml.ts`. A page that must stay out of results takes `BaseLayout`'s `noindex` and stays out of the sitemap.
3. **A removed or moved URL.** Add a redirect as the [deployment guide](../../../docs/deployment.md#local-verification) describes.
4. **Structured data.** Build it with `src/utils/structured-data.ts`. Describe only what the page visibly shows, reuse the shared Person `@id`, and choose a Schema.org type for what the page is, not for the result it might earn.
5. **Alt text.** The test checks that `alt` exists, not that it is right: follow the [accessibility rules](../../../docs/design-system.md#accessibility) for what it says.

## Verification

1. `npm run build`, then read the changed pages' `<head>` in `dist/`.
2. Run `npm test -- tests/seo.spec.ts` at both base paths ([how](../../../docs/deployment.md#local-verification)), plus the AGENTS.md rows that match the change.
3. When JSON-LD changes, validate one built page with Google's Rich Results Test or the Schema.org validator, and report it as manual.
4. Report anything left to the owner, such as description wording that needs facts only they have.
