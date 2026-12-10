import { homeCategories, type HomeCategoryId } from './home-categories'
import type { StorefrontPalette } from './lib/storefront-accent'

export type SceneCopy = { title: string; description: string; action?: string; artwork?: HomeCategoryId; image?: { path: string; alt: string }; palette?: StorefrontPalette }
export type SceneSettings = { featured: readonly string[]; copy: Record<string, SceneCopy> }

const scenes = {
  fiction: {
    palette: 'midnight', image: 'assets/maaya-windy-night.webp',
    alt: 'An open book and a lamp by a window on a windy night',
    title: 'One more chapter.',
    description: 'The wind is up, the lamp is on, and there’s time for a story. Find a novel to spend the evening with.',
  },
  travel: {
    palette: 'ochre', image: 'assets/maaya-warm-travel.webp',
    alt: 'A book and a folded map by a sunlit train window',
    title: 'Take the long way.',
    description: 'Sun through the train window and a map folded in your pocket. Find books for the journey and the places you’ll meet along the way.',
  },
  'school-guides': {
    palette: 'olive', image: 'assets/study-desk.webp',
    alt: 'A stack of textbooks beside an open notebook and pencil',
    title: 'A fresh page for term.',
    description: 'Explore textbooks and course companions. Ask the shop about editions and titles on your syllabus.',
  },
  nature: {
    palette: 'forest', image: 'assets/maaya-daylight.webp',
    alt: 'Two books on a garden bench beneath ferns',
    title: 'Closer to the wild.',
    description: 'Spend a little time outdoors with books about the places, plants and creatures we live alongside.',
  },
  'exam-prep': {
    palette: 'ink', image: 'assets/maaya-exam-prep.webp',
    alt: 'An open maths exercise book beside a clock and index cards',
    title: 'Ready for exam day.',
    description: 'Browse preparation guides, previous-year papers and practice sets for your exam.',
  },
} satisfies Record<HomeCategoryId, { palette: StorefrontPalette; image: string; alt: string; title: string; description: string }>

export const homeScenes = homeCategories.map(category => ({ ...category, ...scenes[category.id] }))
export type HomeScene = Omit<(typeof homeScenes)[number], 'id' | 'label' | 'action'> & { id: string; label: string; action: string }
export const defaultSceneSettings: SceneSettings = { featured: homeCategories.map(category => category.id), copy: {} }

export function getHomeScenes(settings = defaultSceneSettings, categories: readonly { id: string; label: string }[] = []): HomeScene[] {
  const selected = settings.featured.flatMap(id => {
    const preset = homeScenes.find(scene => scene.id === id)
    const category = categories.find(item => item.id === id)
    if (!preset && !category) return []
    const label = category?.label ?? preset!.label
    const copy = Object.hasOwn(settings.copy, id) ? settings.copy[id] : undefined
    const artwork = copy?.artwork ? scenes[copy.artwork] : (preset ?? homeScenes[0])
    return [{
      ...artwork,
      ...(copy?.image && { image: copy.image.path, alt: copy.image.alt }),
      palette: copy?.palette ?? artwork.palette,
      id,
      label,
      action: copy?.action ?? (preset?.label === label ? preset.action : 'Browse ' + label),
      title: copy?.title ?? preset?.title ?? label,
      description: copy?.description ?? preset?.description ?? 'Explore books in ' + label + '.',
    }]
  })
  return selected.length >= 2 ? selected : homeScenes
}
