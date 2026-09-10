import { useEffect, useState } from 'react'
import type { JournalArticle } from '../editorial'
import { publicPath } from '../lib/site-url'
import { field, slugPattern, type Catalogue, type Homepage, type Journal, type JournalUpload } from './types'
import { StudioForm, useStudioDrafts } from './StudioForm'
import styles from './Studio.module.css'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const imageLimit = 2 * 1024 * 1024

function readImage(image: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(image)
  })
}

const paragraphs = (body: string) => body.split(/\r?\n\s*\r?\n/).map(paragraph => paragraph.trim()).filter(Boolean)

export function JournalWorkspace({ catalogue, journal, revision, feature, save }: {
  catalogue: Catalogue
  journal: Journal
  revision: string
  feature: Homepage['journal']
  save: (journal: Journal, upload?: JournalUpload) => Promise<boolean>
}) {
  const featuredSlug = feature.featuredArticleSlug
  const [slug, setSlug] = useState(featuredSlug)
  const { guard } = useStudioDrafts()
  const article = journal.articles.find(entry => entry.slug === slug)

  return <>
    <div className={styles.journalToolbar}>
      <label>Article<select value={slug} onChange={event => {
        const next = event.target.value
        guard(() => setSlug(next), 'journal-article')
      }}>
        <option value="">New article</option>
        {journal.articles.map(entry => <option key={entry.slug} value={entry.slug}>{entry.title}{entry.slug === featuredSlug ? ' · Homepage feature' : ''}</option>)}
      </select></label>
      <button type="button" onClick={() => guard(() => setSlug(''), 'journal-article')} disabled={!slug}>New article</button>
    </div>
    <JournalEditor key={slug + ':' + revision} article={article} catalogue={catalogue} feature={slug === featuredSlug ? feature : undefined} save={async (next, upload) => {
      const articles = article ? journal.articles.map(entry => entry.slug === slug ? next : entry) : [...journal.articles, next]
      const saved = await save({ ...journal, articles }, upload)
      if (saved) setSlug(next.slug)
      return saved
    }} />
  </>
}

function JournalEditor({ article, catalogue, feature, save }: {
  article?: JournalArticle
  catalogue: Catalogue
  feature?: Homepage['journal']
  save: (article: JournalArticle, upload?: JournalUpload) => Promise<boolean>
}) {
  const [draft, setDraft] = useState({
    title: article?.title ?? '', category: article?.category ?? '', time: article?.time ?? '',
    intro: article?.intro ?? '', body: article?.paragraphs.join('\n\n') ?? '', alt: article?.image?.alt ?? '',
  })
  const [file, setFile] = useState<File>()
  const [imageUrl, setImageUrl] = useState('')
  const [imageError, setImageError] = useState('')
  const [preview, setPreview] = useState<'article' | 'homepage'>('article')
  const existingImage = article?.image
  const image = imageUrl || (existingImage ? publicPath('/' + existingImage.path) : '')
  const homepage = preview === 'homepage'

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  return <div className={styles.journalSplit}>
    <section className={styles.panel} aria-labelledby="journal-editor-heading">
      <h2 id="journal-editor-heading">{article ? 'Edit article' : 'Write an article'}</h2>
      <StudioForm id="journal-article" onDraft={data => setDraft({
        title: field(data, 'title'), category: field(data, 'category'), time: field(data, 'time'),
        intro: field(data, 'intro'), body: field(data, 'body'), alt: field(data, 'imageAlt'),
      })} save={async data => {
        const next = {
          slug: article?.slug ?? field(data, 'slug'), title: field(data, 'title'), category: field(data, 'category'),
          time: field(data, 'time'), intro: field(data, 'intro'), book: Number(data.get('book')),
          artStyle: field(data, 'artStyle'), paragraphs: paragraphs(field(data, 'body')),
          ...(existingImage && { image: { ...existingImage, alt: field(data, 'imageAlt') } }),
        }
        const selected = data.get('image')
        let upload: JournalUpload | undefined
        if (selected instanceof File && selected.name) {
          try { upload = { slug: next.slug, base64: await readImage(selected), alt: field(data, 'imageAlt') } }
          catch { setImageError('The selected image could not be read. Choose it again.'); return false }
        }
        return save(next, upload)
      }}>
        <label>Title<input name="title" defaultValue={article?.title} required /></label>
        <label>URL slug<input name="slug" defaultValue={article?.slug} pattern={slugPattern} readOnly={!!article} required /></label>
        <div className={styles.formPair}>
          <label>Category<input name="category" defaultValue={article?.category} required /></label>
          <label>Read time<input name="time" defaultValue={article?.time} placeholder="5 min read" required /></label>
        </div>
        <label>Introduction<textarea name="intro" rows={3} defaultValue={article?.intro} required /></label>
        <label>Article body<textarea name="body" rows={10} defaultValue={article?.paragraphs.join('\n\n')} required aria-describedby="journal-body-instructions" /></label>
        <p id="journal-body-instructions" className={styles.hint}>Leave a blank line between paragraphs.</p>
        <div className={styles.imageFields}>
          <label>Article image<input name="image" type="file" accept={imageTypes.join(',')} aria-describedby="journal-image-instructions" onChange={event => {
            const selected = event.target.files?.[0]
            const error = selected && (selected.size > imageLimit || !imageTypes.includes(selected.type))
              ? 'Choose a JPEG, PNG, or WebP image up to 2 MB.' : ''
            event.target.setCustomValidity(error)
            setImageError(error)
            setImageUrl('')
            setFile(!error ? selected : undefined)
          }} /></label>
          <p id="journal-image-instructions" className={styles.hint}>JPEG, PNG or WebP, up to 2 MB. The featured article’s image also appears on the homepage.</p>
          {imageError && <p role="alert">{imageError}</p>}
          <label>Image alt text<input name="imageAlt" maxLength={200} defaultValue={existingImage?.alt} required={!!(file || existingImage)} /></label>
        </div>
        <label>Companion book<select name="book" defaultValue={article?.book ?? ''} required>
          <option value="">Choose a book</option>
          {catalogue.books.map(book => <option key={book.id} value={book.id}>{book.title} · {book.author}</option>)}
        </select></label>
        <label>Fallback artwork<select name="artStyle" defaultValue={article?.artStyle ?? 'book'}>
          <option value="book">Book</option><option value="bookmark">Bookmark</option><option value="feather">Feather</option>
        </select></label>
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
      <article className={styles.previewArticle}>
        {image ? <img src={image} alt={draft.alt} /> : homepage ? <img src={publicPath('/margin-journal-desk.webp')} alt="A pencil-marked notebook on a reader’s table" /> : null}
        <div className={styles.previewCopy}>
          <p className={styles.hint}>{[homepage ? feature?.eyebrow : draft.category, draft.time].filter(Boolean).join(' · ')}</p>
          <h3>{homepage && feature ? <>{feature.titleLine}{feature.emphasis && <> <em>{feature.emphasis}</em></>}</> : draft.title || 'Your article title'}</h3>
          {(homepage ? feature?.description.join(' ') : draft.intro) && <p className={styles.previewIntro}>{homepage ? feature?.description.join(' ') : draft.intro}</p>}
          {!homepage && paragraphs(draft.body).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
      </article>
    </section>
  </div>
}
