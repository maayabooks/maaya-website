export const homeCategories = [
  { id: 'fiction', label: 'Fiction', action: 'Browse fiction' },
  { id: 'travel', label: 'Travel', action: 'Browse travel' },
  { id: 'nature', label: 'Nature', action: 'Browse nature' },
  { id: 'school-guides', label: 'College guides', action: 'Browse college guides' },
  { id: 'exam-prep', label: 'Exam books', action: 'Browse exam books' },
] as const

export type HomeCategoryId = (typeof homeCategories)[number]['id']
