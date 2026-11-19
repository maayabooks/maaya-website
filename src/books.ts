import type { CollectionBookOrder, PublisherBookCategories } from './collection-categories'
import type { PublisherBookDetails } from './home-shelf-picks'
import catalog from '../.cache/content/catalog.json'
export const genres = catalog.genres
export const managedSectionIds = new Set((catalog as { managedSectionIds?: string[] }).managedSectionIds)
export const collectionBookOrder = (catalog as { collectionBookOrder?: CollectionBookOrder }).collectionBookOrder
export const publisherBookCategories = (catalog as { publisherBookCategories?: PublisherBookCategories }).publisherBookCategories
export const publisherBookDetails = (catalog as { publisherBookDetails?: PublisherBookDetails }).publisherBookDetails
export const bookCoverImages = (catalog as { bookCoverImages?: Record<string, string> }).bookCoverImages ?? {}
export const languages = catalog.languages
export const unknownBookLanguage = { id: 'und', direction: 'ltr', label: '', nativeLabel: '' }
type BookRecord = (typeof catalog.books)[number]
export type CatalogueBook = Omit<BookRecord, 'year' | 'languageIds' | 'cover' | 'description' | 'note'> & {
  year?: string
  languageIds?: string[]
  cover?: { style: string; footer: string }
  description?: string
  note?: string
}
export type Book = Omit<CatalogueBook, 'languageIds'> & {
  genre: string
  style: string
  languageLabel: string
  primaryLanguage: (typeof languages)[number]
  languageIds: string[]
}
export const books: Book[] = (catalog.books as CatalogueBook[]).map(book => {
  const languageIds = book.languageIds ?? []
  const editions = languageIds.map(id => languages.find(language => language.id === id)!)
  return {
    ...book,
    languageIds,
    genre: genres.find(genre => genre.id === book.genreId)!.label,
    style: book.cover?.style ?? 'small',
    languageLabel: editions.map(language => language.label).join(', '),
    primaryLanguage: editions[0] ?? unknownBookLanguage,
  }
})
export const findBook = (id: number) => books.find(book => book.id === id)!
