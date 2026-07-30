import picks from './home-shelf-picks.json'
import type { HomeCategoryId } from './home-categories'

export type PublisherBook = { id: string; title: string; author: string; coverFile: string; source: string }

export const homeShelfPicks: Record<HomeCategoryId, PublisherBook[]> = picks
