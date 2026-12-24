// Shared by the content schema, the site, and the book scripts, which Node runs
// directly: keep this file free of imports and of syntax type stripping rejects.

export const bookStatuses = ['reading', 'finished', 'wishlist'] as const;
export type BookStatus = (typeof bookStatuses)[number];

/** Lowercase kebab-case, the shape of every book ID and project slug. */
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** An ISBN-10 or ISBN-13 without separators. */
export const isbnPattern = /^(?:\d{9}[\dX]|\d{13})$/;
