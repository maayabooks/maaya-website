import type { HomeCategoryId } from './home-categories'

export type PublisherBook = { id: string; title: string; author: string; coverFile: string; source: string }

// Publisher-listed editions for the homepage shelves. These are enquiry picks and carry no stock status.
export const homeShelfPicks: Record<HomeCategoryId, PublisherBook[]> = {
  'fiction': [],
  'travel': [
    {
      id: 'charley', title: 'Travels with Charley in Search of America', author: 'John Steinbeck', coverFile: 'charley.jpg',
      source: 'https://www.penguinrandomhouse.com/books/324476/travels-with-charley-in-search-of-america-by-john-steinbeck-introduction-by-jay-parini/',
    },
    {
      id: 'railway', title: 'The Great Railway Bazaar', author: 'Paul Theroux', coverFile: 'railway.jpg',
      source: 'https://www.penguin.co.uk/books/22237/the-great-railway-bazaar-by-paul-theroux/9780141038841',
    },
  ],
  'school-guides': [
    {
      id: 'calculus', title: 'Calculus Volume 1', author: 'Gilbert Strang & Edwin Herman', coverFile: 'calculus.jpg',
      source: 'https://openstax.org/details/books/calculus-volume-1',
    },
    {
      id: 'physics', title: 'University Physics Volume 1', author: 'Samuel J. Ling, Jeff Sanny & William Moebs', coverFile: 'physics.jpg',
      source: 'https://openstax.org/details/books/university-physics-volume-1',
    },
    {
      id: 'chemistry', title: 'Chemistry 2e', author: 'Paul Flowers, Klaus Theopold, Richard Langley & William R. Robinson', coverFile: 'chemistry.jpg',
      source: 'https://openstax.org/details/books/chemistry-2e',
    },
    {
      id: 'biology', title: 'Biology 2e', author: 'Mary Ann Clark, Matthew Douglas & Jung Choi', coverFile: 'biology.jpg',
      source: 'https://openstax.org/details/books/biology-2e',
    },
    {
      id: 'economics', title: 'Principles of Economics 3e', author: 'Steven A. Greenlaw, David Shapiro & Daniel MacDonald', coverFile: 'economics.jpg',
      source: 'https://openstax.org/details/books/principles-economics-3e',
    },
  ],
  'nature': [
    {
      id: 'mountain', title: 'The Living Mountain', author: 'Nan Shepherd', coverFile: 'mountain.jpg',
      source: 'https://canongate.co.uk/books/1174-the-living-mountain-a-celebration-of-the-cairngorm-mountains-of-scotland/',
    },
    {
      id: 'trees', title: 'The Hidden Life of Trees', author: 'Peter Wohlleben', coverFile: 'trees.jpg',
      source: 'https://greystonebooks.com/collections/peter-wohlleben/products/the-hidden-life-of-trees',
    },
  ],
  'exam-prep': [
    {
      id: 'jee', title: 'JEE Main Chapter-wise Previous Years Solved Papers (2002–2026)', author: 'Disha Experts', coverFile: 'jee.jpg',
      source: 'https://dishapublication.com/products/disha-25-chapter-wise-jee-main-previous-years-solved-papers-2002-2026-18th-edition-physics-chemistry-mathematics-pyqs-new-syllabus-question-bank-fully-solved',
    },
    {
      id: 'neet', title: 'NTA NEET (UG) Previous Years Solved Papers (2025–2006)', author: 'Disha Experts', coverFile: 'neet.jpg',
      source: 'https://dishapublication.com/products/20-previous-years-nta-neet-ug-year-wise-solved-papers-2025-2006-with-7-reheld-papers-value-added-notes-7th-edition-neet-pyqs-question-bank-2026',
    },
    {
      id: 'cuet', title: 'Target CUET (UG) 2026 General Aptitude Test', author: 'Disha Experts', coverFile: 'cuet.jpg',
      source: 'https://dishapublication.com/products/disha-target-cuet-ug-2026-general-aptitude-test-with-10-practice-sets-21-previous-year-solved-papers-5th-edition-pyqs-practice-question-bank-mcqs-ar-msqs-passage-based-questions',
    },
    {
      id: 'upsc', title: 'UPSC Civil Services IAS Prelims Previous Year Solved Papers (1995–2025)', author: 'Mrunal Patel', coverFile: 'upsc.jpg',
      source: 'https://dishapublication.com/products/disha-31-topic-wise-upsc-civil-services-ias-prelims-previous-year-solved-papers-1-2-1995-2025-by-mrunal-patel-16th-edition-general-studies-aptitude-csat-pyqs-question-bank-for-2026-exam',
    },
    {
      id: 'clat', title: 'CLAT Previous Year Solved Papers & Mock Tests', author: 'Disha Experts', coverFile: 'clat.jpg',
      source: 'https://dishapublication.com/products/5-year-wise-clat-new-pattern-previous-year-solved-papers-2024-2020-with-10-mock-tests-3rd-edition-120-passage-based-mcqs-useful-for-ailet-slat-llb-2025-law-exams',
    },
  ],
}
