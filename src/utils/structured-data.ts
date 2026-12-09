import { isoCalendarDate } from './format';

/** The site's name in social cards and search results. */
export const siteName = 'Bernardo Severo — Personal Log';

/** A Schema.org JSON-LD object, rendered in a page's head. */
export type StructuredData = Record<string, unknown>;

export interface PersonFacts {
  name: string;
  title: string;
  links: readonly { url: string }[];
}

export interface PostFacts {
  title: string;
  description: string;
  publishedAt: Date;
  updatedAt?: Date;
}

const schemaContext = 'https://schema.org';

/** One identifier for the person, so every page's data describes the same entity. */
export function personId(homeUrl: URL): string {
  return `${homeUrl.href}#person`;
}

/** The person the site is about, with the public profiles the CV already links. */
export function personSchema(person: PersonFacts, homeUrl: URL): StructuredData {
  return {
    '@context': schemaContext,
    '@type': 'Person',
    '@id': personId(homeUrl),
    name: person.name,
    jobTitle: person.title,
    url: homeUrl.href,
    sameAs: person.links.map(({ url }) => url),
  };
}

export function websiteSchema(homeUrl: URL): StructuredData {
  return {
    '@context': schemaContext,
    '@type': 'WebSite',
    name: siteName,
    url: homeUrl.href,
  };
}

/**
 * A post as an article. Content dates have no time of day, so they stay calendar dates;
 * dateModified falls back to the publication date.
 */
export function blogPostingSchema(
  post: PostFacts,
  postUrl: URL,
  author: { name: string; homeUrl: URL },
): StructuredData {
  return {
    '@context': schemaContext,
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: isoCalendarDate(post.publishedAt),
    dateModified: isoCalendarDate(post.updatedAt ?? post.publishedAt),
    url: postUrl.href,
    mainEntityOfPage: postUrl.href,
    author: {
      '@type': 'Person',
      '@id': personId(author.homeUrl),
      name: author.name,
      url: author.homeUrl.href,
    },
  };
}

/**
 * JSON for an inline script element. Escaping "<" keeps a value such as "</script>"
 * from closing the element early.
 */
export function serializeJsonLd(data: StructuredData): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}
