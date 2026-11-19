import journal from '../.cache/content/journal.json'
import collections from '../.cache/content/reading-lists.json'
export type JournalImage = { path: string; alt: string }
export type JournalAuthor = { name?: string; subtext?: string; url?: string; image?: string }
export type JournalArticle = Omit<(typeof journal.articles)[number], 'image' | 'artStyle' | 'book' | 'author'> & { image?: JournalImage; author?: JournalAuthor }
export const articles: JournalArticle[] = journal.articles
export const readingLists = collections.lists
