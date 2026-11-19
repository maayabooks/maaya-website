import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { publicPath } from '../lib/site-url'
import { format, site, ui } from '../content'
import type { JournalArticle } from '../editorial'
import { SiteLink as Link } from './SiteLink'

export const defaultJournalAuthor = {
  name: format(ui.journal.byline, { brand: site.brand.name }),
  subtext: ui.journal.bylineNote,
}

function authorPage(value?: string) {
  if (!value || !/^https?:\/\//i.test(value)) return undefined
  try {
    const url = new URL(value)
    return url.href
  } catch { return undefined }
}

export function JournalArticleView({ article, imageSrc, authorImageSrc, preview = false }: {
  article: Pick<JournalArticle, 'title' | 'category' | 'time' | 'intro' | 'paragraphs' | 'author'>
  imageSrc?: { src: string; alt: string }
  authorImageSrc?: string
  preview?: boolean
}) {
  const back = <><ArrowLeft size={15} aria-hidden="true" />{ui.journal.back}</>
  const Heading = preview ? 'h3' : 'h1'
  const author = article.author
  const authorName = author?.name || defaultJournalAuthor.name
  const authorSubtext = author?.subtext ?? defaultJournalAuthor.subtext
  const authorImage = authorImageSrc || (author?.image && publicPath('/' + author.image))
  const authorUrl = authorPage(author?.url)
  const byline = <>
    {authorImage ? <img className="journal-author-image" src={authorImage} alt="" /> : <span className="author-monogram" aria-hidden="true">{site.brand.monogram}</span>}
    <span><strong>{authorName}</strong>{authorSubtext && <small>{authorSubtext}</small>}</span>
    {authorUrl && <ArrowUpRight className="journal-author-link-icon" size={16} aria-hidden="true" />}
  </>
  return <article className="article-page">
    {preview ? <span className="back-button">{back}</span> : <Link data-scroll-reveal className="back-button" href="/journal">{back}</Link>}
    <div className="page-heading">
      <div className="eyebrow">{[article.category, article.time].filter(Boolean).join(' · ')}</div>
      <Heading>{article.title}</Heading>
      {article.intro && <p>{article.intro}</p>}
    </div>
    {authorUrl
      ? <a className="article-byline" aria-label={[authorName, authorSubtext].filter(Boolean).join(", ")} href={authorUrl} target={preview ? '_blank' : undefined} rel={preview ? 'noopener noreferrer' : undefined}>{byline}</a>
      : <div className="article-byline">{byline}</div>}
    {imageSrc && <img className="journal-article-photo" src={imageSrc.src} alt={imageSrc.alt} />}
    <div className="article-body">
      {article.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      <span data-scroll-reveal className="article-end" aria-hidden="true">✳</span>
    </div>
  </article>
}
