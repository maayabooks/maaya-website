import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, Feather } from 'lucide-react'
import { articles, type JournalArticle } from '../editorial'
import { home, ui } from '../content'
import { publicPath } from '../lib/site-url'
import { findBook } from '../books'
import { Cover } from '../Cover'
import { SiteLink as Link } from './SiteLink'

const journalArt = { book: BookOpen, bookmark: Bookmark, feather: Feather } as const

const journal = home.journal

function FeaturedJournalStory({ article, heading: Heading }: { article: JournalArticle; heading: 'h2' | 'h3' }) {
  const book = findBook(article.book)
  const reveal = Heading === 'h2' || undefined
  return <article className="journal-editorial">
    <div className="journal-editorial-art" data-scroll-reveal={reveal}>
      <img className="story-photo" src={publicPath('/' + (article.image?.path ?? 'margin-journal-desk.webp'))} width="1200" height="800" alt={article.image?.alt ?? 'A pencil-marked notebook and fountain pen on a reader’s table'} loading="lazy" />
    </div>
    <div className="journal-editorial-copy">
      <p className="journal-editorial-kicker" data-scroll-reveal={reveal}>{journal.eyebrow}<span> · {article.time}</span></p>
      <Heading data-scroll-reveal={reveal}>{journal.titleLine}{journal.emphasis && <> <em>{journal.emphasis}</em></>}</Heading>
      <p data-scroll-reveal={reveal}>{journal.description.join(' ')}</p>
      <div className="journal-editorial-links" data-scroll-reveal={reveal}>
        <Link href={`/journal/${journal.featuredArticleSlug}`} className="home-inline-link journal-feature-link">{journal.linkLabel}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        {book && <Link href={'/book/' + book.id} className="journal-companion">
          <span className="journal-editorial-book"><Cover book={book} /></span>
          <span><small>Read alongside</small><strong>{book.title}</strong><span>{book.author}</span></span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>}
      </div>
    </div>
  </article>
}

export function JournalIndex({ entries = articles, preview = false }: { entries?: readonly JournalArticle[]; preview?: boolean }) {
  const featured = entries.find(article => article.slug === journal.featuredArticleSlug)
  const others = entries.filter(article => article !== featured)
  const beside = featured ? others.slice(0, 2) : []
  const previewLimit = featured ? 2 : 3
  const more = others.slice(beside.length, preview ? previewLimit : undefined)
  const Heading = preview ? 'h3' : 'h2'

  return <div className="journal-index">
    {featured && <div className="journal-index-layout">
      <FeaturedJournalStory article={featured} heading={Heading} />
      {beside.length > 0 && <div className="journal-teasers">
        {beside.map(article => <article className="journal-teaser" key={article.slug}>
          <p className="journal-teaser-meta">{article.category} · {article.time}</p>
          <Heading><Link href={`/journal/${article.slug}`}>{article.title}<ArrowRight size={17} aria-hidden="true" /></Link></Heading>
          <p>{article.intro}</p>
        </article>)}
      </div>}
    </div>}
    {more.length > 0 && <section className="journal-more" aria-labelledby="journal-more-title">
      <h2 id="journal-more-title">More from the journal</h2>
      <div className="journal-more-grid">
        {more.map((article, index) => {
          const Icon = journalArt[article.artStyle as keyof typeof journalArt] ?? BookOpen
          return <Link className={`journal-card journal-${index % 3}`} key={article.slug} href={`/journal/${article.slug}`}>
            <div className={`journal-card-media${article.image ? '' : ' journal-art'}`}>
              {article.image ? <img className="journal-card-photo" src={publicPath('/' + article.image.path)} alt={article.image.alt} loading="lazy" />
                : <Icon aria-hidden="true" />}
            </div>
            <div className="eyebrow">{article.category}<span className="read-time">{article.time}</span></div>
            <h3>{article.title}</h3>
            <p>{article.intro}</p>
            <span className="text-button">{ui.journal.read}<ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        })}
      </div>
    </section>}
  </div>
}
