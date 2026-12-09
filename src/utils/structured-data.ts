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

/** The person the site is about, with the public profiles the CV already links. */
export function personSchema(person: PersonFacts, homeUrl: URL): StructuredData {
  return {
    '@context': schemaContext,
    '@type': 'Person',
    name: person.name,
    jobTitle: person.title,
    url: homeUrl.href,
    sameAs: person.links.map(({ url }) => url),
  };
}

export function websiteSchema(name: string, homeUrl: URL): StructuredData {
  return {
    '@context': schemaContext,
    '@type': 'WebSite',
    name,
    url: homeUrl.href,
  };
}

/** A post as an article; dateModified falls back to the publication date. */
export function blogPostingSchema(
  post: PostFacts,
  postUrl: URL,
  author: { name: string; url: URL },
): StructuredData {
  return {
    '@context': schemaContext,
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt.toISOString(),
    dateModified: (post.updatedAt ?? post.publishedAt).toISOString(),
    url: postUrl.href,
    mainEntityOfPage: postUrl.href,
    author: { '@type': 'Person', name: author.name, url: author.url.href },
  };
}

/**
 * JSON for an inline script element. Escaping "<" keeps a value such as "</script>"
 * from closing the element early.
 */
export function serializeJsonLd(data: StructuredData): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}
