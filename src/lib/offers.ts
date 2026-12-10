import content from '../../.cache/content/offers.json'

export type Offer = {
  id: string
  enabled: boolean
  badge: string
  title: string
  highlight: string
  description: string
  theme: 'sage' | 'butter' | 'clay'
  code: string
  terms: string
  cta: { label: string; href: string; newTab: boolean }
  bookIds: number[]
  startsAt: string | null
  endsAt: string | null
}
export type OffersConfig = Omit<typeof content, 'items'> & { items: Offer[] }
export const offers: OffersConfig = content

/** Preserve editorial order; scheduled windows include the start and exclude the end. */
export function activeOffers(config: OffersConfig, now = Date.now()): Offer[] {
  if (!config.enabled) return []
  return config.items.filter(offer => offer.enabled
    && (offer.startsAt === null || Date.parse(offer.startsAt) <= now)
    && (offer.endsAt === null || now < Date.parse(offer.endsAt)))
    .slice(0, config.maxVisible)
}
