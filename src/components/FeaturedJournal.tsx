import { ArrowUpRight } from 'lucide-react'
import { SiteLink as Link } from './SiteLink'
import { home } from '../content'
import { articles } from '../editorial'
import { findBook } from '../books'
import { Cover } from '../Cover'

export type JournalFeatureContent = Omit<typeof home.journal, 'sectionTitle' | 'sectionIntro'> & { sectionTitle?: string; sectionIntro?: string }

const journalPreviews = [
  { title: 'A book for the train', line: 'On choosing a travelling companion that fits in a coat pocket.', time: '3 min read' },
  { title: 'Notes in the margins', line: 'The small things we leave behind in the books we lend.', time: '4 min read' },
]

export function FeaturedJournal({ journal = home.journal }: { journal?: JournalFeatureContent }) {
  const article = articles.find(item => item.slug === journal.featuredArticleSlug)
  const book = article && findBook(article.book)
  return <section id="shop-journal" className="home-journal-feature home-section" aria-labelledby="home-journal-title">
    <div className="home-section-heading">
      <div><h2 id="home-journal-title">{journal.sectionTitle ?? 'The journal'}</h2><p>{journal.sectionIntro ?? 'Notes from the bookshop on what we’re reading and the books we keep coming back to.'}</p></div>
      <Link href="/journal" className="home-inline-link">All journal entries</Link>
    </div>
    <div className="journal-editorial">
      <div className="journal-editorial-copy">
        <p className="journal-editorial-kicker">{journal.eyebrow}{article && <span> · {article.time}</span>}</p>
        <h3>{journal.titleLine}{journal.emphasis && <> <em>{journal.emphasis}</em></>}</h3>
        <p>{journal.description.join(' ')}</p>
        <div className="journal-editorial-links">
          <Link href={`/journal/${journal.featuredArticleSlug}`} className="home-inline-link">{journal.linkLabel}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="journal-editorial-art">
        <img className="story-photo" src={(process.env.NEXT_PUBLIC_BASE_PATH || '') + '/margin-journal-desk.webp'} width="1200" height="800" alt="A pencil-marked notebook and fountain pen on a reader’s table" loading="lazy" />
        {book && <Link href={'/book/' + book.id} className="journal-companion">
          <span className="journal-editorial-book"><Cover book={book} /></span>
          <span><small>Read alongside</small><strong>{book.title}</strong><span>{book.author}</span></span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>}
      </div>
    </div>
    <div className="journal-teasers" aria-label="Upcoming journal posts">
      {journalPreviews.map(post => <article className="journal-teaser" key={post.title}>
        <p className="journal-teaser-meta"><span>Coming soon</span><span>{post.time}</span></p>
        <h3>{post.title}</h3>
        <p>{post.line}</p>
      </article>)}
    </div>
  </section>
}
