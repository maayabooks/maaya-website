import picks from './home-shelf-picks.json'
import type { HomeCategoryId } from './home-categories'

export type PublisherBook = { id: string; title: string; author: string; coverFile: string; source: string; description?: string }

export const homeShelfPicks: Record<HomeCategoryId, PublisherBook[]> = picks

export type PublisherBookDetails = Record<string, Pick<PublisherBook, 'title' | 'author' | 'description'>>

export function publisherBookWithDetails(book: PublisherBook, details?: PublisherBookDetails): PublisherBook {
  return { ...book, ...details?.[book.id] }
}
