import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { articles, type JournalArticle } from '../editorial'
import { home, ui } from '../content'
import { publicPath } from '../lib/site-url'
import { SiteLink as Link } from './SiteLink'

const journal = home.journal

export function JournalFeature({ feature = journal, time, image, heading: Heading, preview = false }: {
  feature?: typeof journal
  time: string
  image?: { src: string; alt: string }
  heading: 'h2' | 'h3'
  preview?: boolean
}) {
  const reveal = Heading === 'h2' || undefined
  const readLink = <>{feature.linkLabel}<ArrowUpRight size={17} aria-hidden="true" /></>
  return <article className="journal-editorial" data-has-image={!!image}>
    {image && <div className="journal-editorial-art" data-scroll-reveal={reveal}>
      <img className="story-photo" src={image.src} width="1200" height="800" alt={image.alt} loading="lazy" />
    </div>}
    <div className="journal-editorial-copy">
      <p className="journal-editorial-kicker" data-scroll-reveal={reveal}>{feature.eyebrow}{time && <span> · {time}</span>}</p>
      <Heading data-scroll-reveal={reveal}>{feature.titleLine}{feature.emphasis && <> <em>{feature.emphasis}</em></>}</Heading>
      <p data-scroll-reveal={reveal}>{feature.description.join(' ')}</p>
      <div className="journal-editorial-links" data-scroll-reveal={reveal}>
        {preview ? <span className="home-inline-link journal-feature-link">{readLink}</span>
          : <Link href={`/journal/${feature.featuredArticleSlug}`} className="home-inline-link journal-feature-link">{readLink}</Link>}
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
      <JournalFeature time={featured.time} heading={Heading} image={featured.image && { src: publicPath('/' + featured.image.path), alt: featured.image.alt }} />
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
        {more.map(article => {
          return <Link className="journal-card" key={article.slug} href={`/journal/${article.slug}`}>
            {article.image && <div className="journal-card-media">
              <img className="journal-card-photo" src={publicPath('/' + article.image.path)} alt={article.image.alt} loading="lazy" />
            </div>}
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
