import { ArrowLeft, House, ImageIcon, Plus } from 'lucide-react'
import { defaultJournalAuthor, JournalArticleView } from '../components/JournalArticleView'
import { JournalFeature } from '../components/JournalIndex'
import { useState } from 'react'
import type { JournalArticle } from '../editorial'
import { publicPath } from '../lib/site-url'
import { field, slugPattern, suggestedSlug, type Homepage, type Journal, type JournalUpload } from './types'
import { StudioForm, useStudioDrafts } from './StudioForm'
import { StudioImageField, readImage } from './StudioImageField'
import styles from './Studio.module.css'

const paragraphs = (body: string) => body.split(/\r?\n\s*\r?\n/).map(paragraph => paragraph.trim()).filter(Boolean)

export function JournalWorkspace({ slug, select, journal, revision, feature, save, saveFeature }: {
  slug: string | null
  select: (slug: string | null) => void
  journal: Journal
  revision: string
  feature: Homepage['journal']
  save: (journal: Journal, upload?: JournalUpload[]) => Promise<boolean>
  saveFeature: (article: JournalArticle) => Promise<boolean>
}) {
  const featuredSlug = feature.featuredArticleSlug
  const { guard } = useStudioDrafts()
  const article = journal.articles.find(entry => entry.slug === slug)

  if (slug === null) return <>
    <StudioForm key={featuredSlug} id="journal-feature" save={async data => {
      const selected = journal.articles.find(entry => entry.slug === field(data, 'featuredArticle'))
      return !!selected && (selected.slug === featuredSlug || await saveFeature(selected))
    }}>
      <div className={styles.journalFeaturePicker}>
        <label>Homepage article
          <select name="featuredArticle" defaultValue={featuredSlug}>
            {journal.articles.map(entry => <option key={entry.slug} value={entry.slug}>{entry.title}</option>)}
          </select>
        </label>
        <button type="submit">Save featured article</button>
      </div>
    </StudioForm>
    <ul className={styles.journalLibrary} aria-label="Journal articles">
    {journal.articles.map(entry => <li key={entry.slug}>
      <button type="button" className={styles.journalCard} aria-label={'Open ' + entry.title}
        aria-describedby={entry.slug === featuredSlug ? 'journal-feature-' + entry.slug : undefined} onClick={() => guard(() => select(entry.slug), 'journal-feature')}>
        <span className={styles.journalCardMedia}>
          {entry.image ? <img src={publicPath('/' + entry.image.path)} alt={entry.image.alt} loading="lazy" />
            : <ImageIcon size={32} strokeWidth={1.4} aria-hidden="true" />}
          {entry.slug === featuredSlug && <span className={styles.journalCardFeature} title="Homepage feature">
            <House size={17} aria-hidden="true" />
            <span id={'journal-feature-' + entry.slug} className={styles.visuallyHidden}>Homepage feature</span>
          </span>}
        </span>
        <span className={styles.journalCardMeta}>{entry.category} · {entry.time}</span>
        <strong>{entry.title}</strong>
        <span>{entry.intro}</span>
      </button>
    </li>)}
    <li><button type="button" className={styles.journalAdd} onClick={() => guard(() => select(''), 'journal-feature')}><Plus size={30} aria-hidden="true" />Add article</button></li>
  </ul>
  </>

  return <>
    <div className={styles.journalToolbar}>
      <button type="button" onClick={() => guard(() => select(null), 'journal-article')}><ArrowLeft size={17} aria-hidden="true" />All articles</button>
    </div>
    <JournalEditor key={slug + ':' + revision} article={article} usedSlugs={journal.articles.map(entry => entry.slug)} feature={slug === featuredSlug ? feature : undefined} save={async (next, upload) => {
      const articles = article ? journal.articles.map(entry => entry.slug === slug ? next : entry) : [...journal.articles, next]
      const saved = await save({ ...journal, articles }, upload)
      if (saved) select(next.slug)
      return saved
    }} />
  </>
}

function JournalEditor({ article, usedSlugs, feature, save }: {
  article?: JournalArticle
  usedSlugs: string[]
  feature?: Homepage['journal']
  save: (article: JournalArticle, upload?: JournalUpload[]) => Promise<boolean>
}) {
  const existingImage = article?.image
  const existingAuthor = article?.author
  const [draft, setDraft] = useState({
    title: article?.title ?? '', category: article?.category ?? '', time: article?.time ?? '',
    intro: article?.intro ?? '', body: article?.paragraphs.join('\n\n') ?? '', alt: existingImage?.alt ?? '',
    authorName: existingAuthor?.name ?? defaultJournalAuthor.name,
    authorSubtext: existingAuthor?.subtext ?? defaultJournalAuthor.subtext,
    authorUrl: existingAuthor?.url ?? '',
  })
  const [imageUrl, setImageUrl] = useState('')
  const [authorImageUrl, setAuthorImageUrl] = useState('')
  const [imageError, setImageError] = useState('')
  const [slugError, setSlugError] = useState('')
  const [preview, setPreview] = useState<'article' | 'homepage'>('article')
  const image = imageUrl || (existingImage && publicPath('/' + existingImage.path))
  const authorImage = authorImageUrl || (existingAuthor?.image && publicPath('/' + existingAuthor.image))
  const homepage = preview === 'homepage'

  return <div className={styles.journalSplit}>
    <section className={styles.panel} aria-labelledby="journal-editor-heading">
      <h2 id="journal-editor-heading">{article ? 'Edit article' : 'Write an article'}</h2>
      <StudioForm id="journal-article" recoveryKey={'journal-article:' + (article?.slug ?? 'new')} onDraft={data => setDraft({
        title: field(data, 'title'), category: field(data, 'category'), time: field(data, 'time'),
        intro: field(data, 'intro'), body: field(data, 'body'), alt: field(data, 'imageAlt'),
        authorName: field(data, 'authorName'), authorSubtext: field(data, 'authorSubtext'), authorUrl: field(data, 'authorUrl'),
      })} save={async data => {
        const slug = article?.slug ?? (field(data, 'slug') || suggestedSlug(field(data, 'title'), 'article'))
        if (!article && usedSlugs.includes(slug)) {
          setSlugError('This article address is already in use. Choose a different address below.')
          return false
        }
        setSlugError('')
        const name = field(data, 'authorName') || defaultJournalAuthor.name
        const subtext = field(data, 'authorSubtext')
        const url = field(data, 'authorUrl')
        const customAuthor = !!(existingAuthor?.image || url || name !== defaultJournalAuthor.name || subtext !== defaultJournalAuthor.subtext)
        const next: JournalArticle = {
          slug, title: field(data, 'title'), category: field(data, 'category'),
          time: field(data, 'time'), intro: field(data, 'intro'), paragraphs: paragraphs(field(data, 'body')),
          ...(existingImage && { image: { ...existingImage, alt: field(data, 'imageAlt') } }),
          ...(customAuthor && { author: { name, subtext, ...(url && { url }), ...(existingAuthor?.image && { image: existingAuthor.image }) } }),
        }
        const uploads: JournalUpload[] = []
        try {
          const cover = data.get('image')
          if (cover instanceof File && cover.name) uploads.push({ slug, target: 'article', base64: await readImage(cover), alt: field(data, 'imageAlt') })
          const avatar = data.get('authorImage')
          if (avatar instanceof File && avatar.name) uploads.push({ slug, target: 'author', base64: await readImage(avatar) })
        } catch {
          setImageError('An image could not be read. Choose the file again.')
          return false
        }
        setImageError('')
        return save(next, uploads.length ? uploads : undefined)
      }}>
        <label>Title<input name="title" defaultValue={article?.title} required /></label>
        {article ? <label>Article address<input value={article.slug} readOnly /></label> : <details open={!!slugError || undefined}>
          <summary>Article address {draft.title && <span>/{suggestedSlug(draft.title, 'article')}</span>}</summary>
          <label>Custom article address<input name="slug" pattern={slugPattern} maxLength={60} placeholder={suggestedSlug(draft.title, 'article')} aria-describedby={slugError ? 'journal-address-error' : undefined} aria-invalid={!!slugError || undefined} onChange={() => setSlugError('')} /></label>
          {slugError && <p id="journal-address-error" role="alert">{slugError}</p>}
        </details>}
        <div className={styles.formPair}>
          <label>Category<input name="category" defaultValue={article?.category} required /></label>
          <label>Read time<input name="time" defaultValue={article?.time} placeholder="5 min read" required /></label>
        </div>
        <label>Introduction<textarea name="intro" rows={3} defaultValue={article?.intro} required /></label>
        <label>Article body<textarea name="body" rows={10} defaultValue={article?.paragraphs.join('\n\n')} required aria-describedby="journal-body-instructions" /></label>
        <p id="journal-body-instructions" className={styles.hint}>Leave a blank line between paragraphs.</p>
        <fieldset className={styles.imageFields}>
          <legend>Article image</legend>
          <StudioImageField name="image" label="Article image" image={image} onPreview={setImageUrl} />
          <label>Image alt text<input name="imageAlt" maxLength={200} defaultValue={existingImage?.alt} required={!!image} /></label>
        </fieldset>
        <fieldset className={styles.imageFields}>
          <legend>Author</legend>
          <StudioImageField name="authorImage" label="Author image" image={authorImage} onPreview={setAuthorImageUrl} />
          <label>Author name<input name="authorName" defaultValue={draft.authorName} /></label>
          <label>Author subtext<input name="authorSubtext" defaultValue={draft.authorSubtext} /></label>
          <label>Author link<input name="authorUrl" type="url" pattern="https?://.+" placeholder="https://example.com/about" defaultValue={draft.authorUrl} /></label>
        </fieldset>
        {imageError && <p role="alert">{imageError}</p>}
        <button type="submit">{article ? 'Save article' : 'Create article'}</button>
      </StudioForm>
    </section>
    <section className={styles.journalPreview} aria-labelledby="journal-preview-heading">
      <header>
        <h2 id="journal-preview-heading">Live preview</h2>
        <div className={styles.actions} role="group" aria-label="Preview format">
          <button type="button" aria-pressed={!homepage} onClick={() => setPreview('article')}>Article</button>
          {feature && <button type="button" aria-pressed={homepage} onClick={() => setPreview('homepage')}>Homepage</button>}
        </div>
      </header>
      <div className={styles.previewArticle}>
        {homepage && feature
          ? <JournalFeature feature={feature} time={draft.time} image={image ? { src: image, alt: draft.alt } : undefined} heading="h3" preview />
          : <JournalArticleView article={{ ...draft, title: draft.title || 'Your article title', paragraphs: paragraphs(draft.body), author: { name: draft.authorName, subtext: draft.authorSubtext, url: draft.authorUrl } }} authorImageSrc={authorImage} imageSrc={image ? { src: image, alt: draft.alt } : undefined} preview />}
      </div>
    </section>
  </div>
}
