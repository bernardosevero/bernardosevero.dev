---
name: working-with-seo
description: Keeps search metadata, crawl files, and structured data correct. Use when adding or editing content in `src/content/` (posts, projects, books, reviews, Home, CV); adding, renaming, or removing a route in `src/pages/`; editing `<head>` metadata, layouts, headings, images, or internal links; changing `robots.txt`, the sitemap, JSON-LD, `public/_redirects`, or base-path handling; or when asked to improve SEO, meta tags, or structured data.
---

# Working with SEO

Most rules are enforced by `tests/seo.spec.ts`; this skill covers what a test cannot judge and the steps that keep the tests meaningful.

## What the tests already enforce

Run `npm test -- tests/seo.spec.ts` at both base paths ([how](../../../docs/deployment.md#local-verification)). It fails when:

- an unknown path stops returning the `404` page, or that page loses `noindex`;
- `robots.txt` or `sitemap.xml` breaks, a sitemap URL does not load, or its canonical differs from the URL listed;
- the sitemap's posts differ from the Blog index, so a draft leaked in or a published post is missing;
- an indexable page repeats another page's title or description, has no description, has other than one `h1`, or skips a heading level;
- an image on an indexable page has no `alt` attribute, `width`, or `height`;
- posts lose `og:type="article"`, their `<time datetime>`, or `BlogPosting` data, or Home and the CV lose `Person` data.

Never weaken one of these checks to make a change pass.

## Judgment calls

1. **Titles and descriptions.** Write a description that says what the page offers in a factual sentence, about 120–160 characters, with no invented claims (see AGENTS.md). Keep titles in the `Page — Bernardo Severo` pattern; a post title past about 60 characters is truncated in results, so put its point first.
2. **A new or renamed route.** `src/pages/sitemap.xml.ts` lists navigation sections, published posts, review pages, and the MCP guide on its own. Add any other public route there. A page that must stay out of results (like the 404) gets `noindex` on `BaseLayout` and stays out of the sitemap.
3. **A removed or moved URL.** Add an exact 301 rule to `public/_redirects`; never a wildcard that also matches the section index.
4. **Structured data.** Use the builders in `src/utils/structured-data.ts` and pass them through the layout's `structuredData` prop. Describe only facts the page visibly shows, reuse the shared Person `@id`, and keep content dates as calendar dates. Pick a Schema.org type for what the page is, not for the result it might earn.
5. **Images.** Meaningful images describe their content in `alt`; decorative ones use `alt=""` and are hidden from assistive technology.

## Verification

1. `npm run build`, then read the changed pages' `<head>` in `dist/`.
2. Run `tests/seo.spec.ts` at both base paths, plus the rows that match the change in AGENTS.md.
3. When JSON-LD changes, validate one built page with Google's Rich Results Test or the Schema.org validator, and report it as a manual check.
4. Report anything left to the owner, such as description wording that needs facts only they have.
