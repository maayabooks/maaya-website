import { useState } from 'react'
import { field, slugPattern, type Catalogue, type Journal } from './types'
import styles from './Studio.module.css'

export function JournalWorkspace({ catalogue, journal, save }: { catalogue: Catalogue; journal: Journal; save: (journal: Journal) => Promise<boolean> }) {
  const [slug, setSlug] = useState('')
  const article = journal.articles.find(entry => entry.slug === slug)

  return <section className={styles.panel}>
    <h2>Journal articles</h2>
    <label>Article<select value={slug} onChange={event => setSlug(event.target.value)}>
      <option value="">Create an article…</option>
      {journal.articles.map(entry => <option key={entry.slug} value={entry.slug}>{entry.title}</option>)}
    </select></label>
    <form key={slug} onSubmit={async event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const next = {
        slug: article?.slug ?? field(data, 'slug'), title: field(data, 'title'), category: field(data, 'category'),
        time: field(data, 'time'), intro: field(data, 'intro'), book: Number(data.get('book')),
        artStyle: field(data, 'artStyle'),
        paragraphs: field(data, 'body').split(/\r?\n\s*\r?\n/).map(paragraph => paragraph.trim()).filter(Boolean),
      }
      const articles = article ? journal.articles.map(entry => entry.slug === slug ? next : entry) : [...journal.articles, next]
      if (await save({ ...journal, articles })) setSlug(next.slug)
    }}>
      <label>Title<input name="title" defaultValue={article?.title} required /></label>
      <label>URL slug<input name="slug" defaultValue={article?.slug} pattern={slugPattern} readOnly={!!article} required /></label>
      <label>Article category<input name="category" defaultValue={article?.category} required /></label>
      <label>Read time<input name="time" defaultValue={article?.time} placeholder="5 min read" required /></label>
      <label>Introduction<textarea name="intro" rows={3} defaultValue={article?.intro} required /></label>
      <label>Article body (leave a blank line between paragraphs)<textarea name="body" rows={10} defaultValue={article?.paragraphs.join('\n\n')} required /></label>
      <label>Companion book<select name="book" defaultValue={article?.book ?? ''} required>
        <option value="">Choose a book</option>
        {catalogue.books.map(book => <option key={book.id} value={book.id}>{book.title} · {book.author}</option>)}
      </select></label>
      <label>Artwork<select name="artStyle" defaultValue={article?.artStyle ?? 'book'}>
        <option value="book">Book</option><option value="bookmark">Bookmark</option><option value="feather">Feather</option>
      </select></label>
      <button type="submit">{article ? 'Save article' : 'Create article'}</button>
    </form>
  </section>
}
