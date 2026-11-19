import { books, genres, managedSectionIds, collectionBookOrder, publisherBookCategories, publisherBookDetails, type Book } from './books'
import { booksInCollectionOrder, categoryBooks, collectionDescription, collectionGenres } from './collection-categories'
import type { PublisherBook } from './home-shelf-picks'

export type BookCategory = { id: string; label: string; description: string; books: (Book | PublisherBook)[] }

export const categories: BookCategory[] = collectionGenres(genres).map(genre => ({
  ...genre,
  description: collectionDescription(genre),
  books: categoryBooks(genre.id, books, managedSectionIds.has(genre.id), undefined, publisherBookDetails),
}))

export const collectionCategories = categories.map(category => ({
  ...category,
  books: booksInCollectionOrder(
    categoryBooks(category.id, books, managedSectionIds.has(category.id), publisherBookCategories, publisherBookDetails),
    collectionBookOrder?.[category.id],
  ),
}))
