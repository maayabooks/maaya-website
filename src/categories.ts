import { books, genres, managedSectionIds, type Book } from './books'
import { homeCategories } from './home-categories'
import { homeShelfPicks, type PublisherBook } from './home-shelf-picks'

// These are display selections, not an inventory of everything in the shop.
const selections: Record<string, { description: string; picks: number[] }> = {
  fiction: { description: 'Other worlds, everyday lives, and stories that stay with you.', picks: [2, 6, 7] },
  'poetry-essays': { description: 'A little reflection. A new perspective. Words worth returning to.', picks: [3, 10, 20] },
  'art-culture': { description: 'For the makers, the observers, and the endlessly curious.', picks: [1, 5, 13] },
  nature: { description: 'Slow down and find a closer connection to the living world.', picks: [4, 11, 12] },
  philosophy: { description: 'Big questions and fresh ideas for the way we live.', picks: [15, 16, 17] },
  memoir: { description: 'Real lives, remarkable journeys, and a little shared humanity.', picks: [] },
  'history': { description: "Lives, civilisations, and the events that shaped our world.", picks: [] },
  'geography': { description: "Read the world through its landscapes, borders, and places.", picks: [] },
  'science': { description: "Follow a question, test an idea, and discover something extraordinary.", picks: [] },
  'psychology': { description: "A closer look at the mind and the ways we make sense of life.", picks: [] },
  'business': { description: "Ideas for building, leading, and starting something of your own.", picks: [] },
  'personal-growth': { description: "Small shifts, useful habits, and room to grow at your own pace.", picks: [] },
  'travel': { description: "A change of scene, a different pace, and a world waiting outside.", picks: [] },
  'food-cooking': { description: "For curious cooks, shared tables, and stories told through food.", picks: [] },
  'childrens': { description: "Small readers, big imaginations, and stories to share aloud.", picks: [] },
  'young-adult': { description: "First adventures, difficult choices, and finding a voice of your own.", picks: [] },
  'mystery': { description: "A clue to follow, a secret to uncover, and just one more chapter.", picks: [] },
  'fantasy': { description: "Step beyond the familiar into worlds with rules of their own.", picks: [] },
  'romance': { description: "Unexpected meetings, enduring connections, and matters of the heart.", picks: [] },
  'classics': { description: "Return to the stories that keep finding new generations of readers.", picks: [] },
}

export type BookCategory = { id: string; label: string; description: string; books: (Book | PublisherBook)[] }

const school = homeCategories.find(({ id }) => id === 'school-guides')!
const exam = homeCategories.find(({ id }) => id === 'exam-prep')!
const catalogueGenres = [...genres, ...[school, exam].filter(category => !genres.some(genre => genre.id === category.id))]
export const categories: BookCategory[] = catalogueGenres.map(genre => {
  const matching = books.filter(book => book.genreId === genre.id)
  if (genre.id === 'school-guides' || genre.id === 'exam-prep') return {
    ...genre,
    description: genre.id === 'school-guides'
      ? 'Textbooks and course companions for college and university.'
      : 'Practice sets and previous-year papers for entrance and competitive exams.',
    books: [...matching, ...homeShelfPicks[genre.id]],
  }
  const curated = selections[genre.id]?.picks ?? []
  const picks = curated.length ? curated.flatMap(id => matching.find(book => book.id === id) ?? []) : matching.slice(0, 3)
  return {
    ...genre,
    description: selections[genre.id]?.description ?? `Discover our picks in ${genre.label.toLowerCase()}.`,
    books: managedSectionIds.has(genre.id) ? matching : picks,
  }
})

