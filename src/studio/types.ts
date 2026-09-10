import type catalog from '../../.cache/content/catalog.json'
import type home from '../../.cache/content/home.json'
import type journal from '../../.cache/content/journal.json'
import type { SceneSettings } from '../home-scenes'
import type { JournalArticle } from '../editorial'

export type Catalogue = typeof catalog & { managedSectionIds?: string[] }
export type Journal = Omit<typeof journal, 'articles'> & { articles: JournalArticle[] }
export type JournalUpload = { slug: string; base64: string; alt: string }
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
