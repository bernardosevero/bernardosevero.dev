import { isVisibleContent } from './content';

interface CatalogBook {
  id: string;
  data: { draft: boolean };
}

interface ReviewEntry {
  id: string;
  body?: string;
}

/**
 * Reviews that get their own page: the review has text and its book is visible.
 * A review without a catalog entry is a content error, so it fails the build.
 */
export function publishedReviews<Book extends CatalogBook, Review extends ReviewEntry>(
  books: readonly Book[],
  reviews: readonly Review[],
): { book: Book; review: Review }[] {
  const booksById = new Map(books.map((book) => [book.id, book]));

  return reviews.flatMap((review) => {
    const book = booksById.get(review.id);
    if (!book) throw new Error(`Book review has no catalog entry: ${review.id}`);
    if (!review.body?.trim() || !isVisibleContent(book)) return [];
    return [{ book, review }];
  });
}
