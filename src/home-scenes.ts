import { homeCategories, type HomeCategoryId } from './home-categories'

export type SceneCopy = { title: string; description: string; action?: string }
export type SceneSettings = { featured: readonly string[]; copy: Record<string, SceneCopy> }

const scenes = {
  fiction: {
    palette: 'midnight', image: 'margin-windy-night.webp',
    alt: 'An open book and a lamp by a window on a windy night',
    title: 'One more chapter.',
    description: 'The wind is up, the lamp is on, and there’s time for a story. Find a novel to spend the evening with.',
  },
  travel: {
    palette: 'ochre', image: 'margin-warm-travel.webp',
    alt: 'A book and a folded map by a sunlit train window',
    title: 'Take the long way.',
    description: 'Sun through the train window and a map folded in your pocket. Find books for the journey and the places you’ll meet along the way.',
  },
  'school-guides': {
    palette: 'olive', image: 'study-desk.webp',
    alt: 'A stack of textbooks beside an open notebook and pencil',
    title: 'A fresh page for term.',
    description: 'Explore textbooks and course companions. Ask the shop about editions and titles on your syllabus.',
  },
  nature: {
    palette: 'forest', image: 'margin-daylight.webp',
    alt: 'Two books on a garden bench beneath ferns',
    title: 'Closer to the wild.',
    description: 'Spend a little time outdoors with books about the places, plants and creatures we live alongside.',
  },
  'exam-prep': {
    palette: 'ink', image: 'margin-exam-prep.webp',
    alt: 'An open maths exercise book beside a clock and index cards',
    title: 'Ready for exam day.',
    description: 'Browse preparation guides, previous-year papers and practice sets for your exam.',
  },
} satisfies Record<HomeCategoryId, { palette: string; image: string; alt: string; title: string; description: string }>

export const homeScenes = homeCategories.map(category => ({ ...category, ...scenes[category.id] }))
export type HomeScene = (typeof homeScenes)[number]
export const defaultSceneSettings: SceneSettings = { featured: homeCategories.map(category => category.id), copy: {} }

export function getHomeScenes(settings = defaultSceneSettings) {
  return homeScenes.map(scene => {
    const copy = settings.copy[scene.id]
    return copy ? { ...scene, title: copy.title, description: copy.description } : scene
  })
}

export function currentSceneSettings(settings = defaultSceneSettings): SceneSettings {
  return { featured: defaultSceneSettings.featured, copy: settings.copy }
}
