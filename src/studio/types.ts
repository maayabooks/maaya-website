import type catalog from '../../.cache/content/catalog.json'
import type home from '../../.cache/content/home.json'
import type journal from '../../.cache/content/journal.json'
import type { SceneSettings } from '../home-scenes'
import type { CollectionBookOrder, PublisherBookCategories } from '../collection-categories'
import type { PublisherBookDetails } from '../home-shelf-picks'
import type { PriceTable } from '../components/BookPrice'
import type { JournalArticle } from '../editorial'
import type { CatalogueBook } from '../books'

export type Catalogue = Omit<typeof catalog, 'books' | 'bookPrices' | 'publisherBookDetails' | 'bookCoverImages'> & { books: CatalogueBook[]; managedSectionIds?: string[]; collectionBookOrder?: CollectionBookOrder; publisherBookCategories?: PublisherBookCategories; publisherBookDetails?: PublisherBookDetails; bookPrices?: PriceTable; bookCoverImages?: Record<string, string> }
export type Journal = Omit<typeof journal, 'articles'> & { articles: JournalArticle[] }
export type JournalUpload = { slug: string; base64: string; target?: 'article' | 'author'; alt?: string }
export type SceneUpload = { slug: string; base64: string; target: 'hero'; alt: string }
export type BookCoverUpload = { target: 'book-cover'; bookId: string; base64: string }
export type StudioUpload = JournalUpload | SceneUpload | BookCoverUpload
export type Homepage = Omit<typeof home, 'scenes'> & { scenes?: SceneSettings }
export type Documents = { catalog: Catalogue; journal: Journal; home: Homepage }
export type StudioContent = { [Key in keyof Documents]: { document: Documents[Key]; revision: string } }

export function reorder<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items]
  if (from >= 0 && to >= 0 && to < next.length) [next[from], next[to]] = [next[to], next[from]]
  return next
}

export function field(form: FormData, name: string) {
  return String(form.get(name) ?? '').trim()
}

export const slugPattern = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*'

export function suggestedSlug(title: string, fallback: string) {
  const slug = title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const key = /^[a-z]/.test(slug) ? slug : [fallback, slug].filter(Boolean).join('-')
  return key.slice(0, 60).replace(/-$/, '')
}
