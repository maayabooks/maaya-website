import journal from '../.cache/content/journal.json'
import collections from '../.cache/content/reading-lists.json'
export type JournalImage = { path: string; alt: string }
export type JournalArticle = Omit<(typeof journal.articles)[number], 'image'> & { image?: JournalImage }
export const articles: JournalArticle[] = journal.articles
export const readingLists = collections.lists
