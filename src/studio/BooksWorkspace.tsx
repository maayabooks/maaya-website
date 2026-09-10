import { useState } from 'react'
import { homeCategories } from '../home-categories'
import { field, reorder, slugPattern, type Catalogue } from './types'
import { StudioForm, useStudioDrafts } from './StudioForm'
import styles from './Studio.module.css'

const coverStyles = ['creative', 'coffee', 'disquiet', 'sweetgrass', 'architecture', 'small']
const academic = homeCategories.filter(({ id }) => id === 'school-guides' || id === 'exam-prep')
type Book = Catalogue['books'][number]

export function studioGenres(catalogue: Catalogue) {
  return [...catalogue.genres, ...academic.filter(({ id }) => !catalogue.genres.some(genre => genre.id === id)).map(({ id, label }) => ({ id, label }))]
}

export function BooksWorkspace({ catalogue, save }: { catalogue: Catalogue; save: (update: Catalogue | ((current: Catalogue) => Catalogue)) => Promise<boolean> }) {
  const { guard, has } = useStudioDrafts()
  const genres = studioGenres(catalogue)
  const [activeId, setActiveId] = useState(genres[0].id)
  const [newBookSection, setNewBookSection] = useState('')
  const [formVersion, setFormVersion] = useState(0)
  const active = genres.find(genre => genre.id === activeId) ?? genres[0]
  const books = catalogue.books.filter(book => book.genreId === active.id)
  const manage = (...ids: string[]) => [...new Set([...(catalogue.managedSectionIds ?? []), ...ids])]

  function moveBook(book: Book, offset: number) {
    const neighbour = books[books.indexOf(book) + offset]
    if (neighbour) void save({ ...catalogue, managedSectionIds: manage(active.id), books: reorder(catalogue.books, catalogue.books.indexOf(book), catalogue.books.indexOf(neighbour)) })
  }

  return <div className={styles.columns}>
    <section className={styles.panel}>
      <h2>Add a book</h2>
      <StudioForm key={formVersion} id="add-book" save={async data => {
        const newSection = field(data, 'genre') === ':new'
        const genreId = newSection ? field(data, 'newId') : field(data, 'genre')
        const book = {
          genreId, title: field(data, 'title'), author: field(data, 'author'),
          year: field(data, 'year'), description: field(data, 'description'), note: field(data, 'note'),
          languageIds: data.getAll('languages').map(String), cover: { style: field(data, 'style'), footer: field(data, 'footer') },
        }
        const saved = await save(current => {
          const currentGenres = studioGenres(current)
          const nextGenres = newSection ? [...currentGenres, { id: genreId, label: field(data, 'newLabel') }] : currentGenres
          const id = Math.max(0, ...current.books.map(entry => entry.id)) + 1
          const managedSectionIds = [...new Set([...(current.managedSectionIds ?? []), genreId])]
          return { ...current, genres: nextGenres, managedSectionIds, books: [...current.books, { ...book, id }] }
        })
        if (saved) {
          setFormVersion(version => version + 1)
          if (!has('rename-section')) setActiveId(genreId)
          setNewBookSection('')
        }
        return saved
      }}>
        <label>Title<input name="title" required /></label>
        <label>Author<input name="author" required /></label>
        <label>Catalogue section<select name="genre" required value={newBookSection} onChange={event => setNewBookSection(event.target.value)}>
          <option value="">Choose a section</option>
          {genres.map(genre => <option key={genre.id} value={genre.id}>{genre.label}</option>)}
          <option value=":new">Create a new section…</option>
        </select></label>
        {newBookSection === ':new' && <>
          <label>New section name<input name="newLabel" required /></label>
          <label>New section URL key<input name="newId" required pattern={slugPattern} maxLength={60} placeholder="for example, graphic-novels" /></label>
        </>}
        <label>Publication year<input name="year" inputMode="numeric" pattern="[0-9]{1,4}" required /></label>
        <label>Languages<select name="languages" multiple required defaultValue={[catalogue.languages[0].id]} size={3}>
          {catalogue.languages.map(language => <option key={language.id} value={language.id}>{language.label}</option>)}
        </select></label>
        <label>Description<textarea name="description" required rows={3} /></label>
        <label>Bookshop note<textarea name="note" required rows={2} /></label>
        <label>Cover design<select name="style">{coverStyles.map(style => <option key={style}>{style}</option>)}</select></label>
        <label>Cover footer<input name="footer" required /></label>
        <button type="submit">Add book</button>
      </StudioForm>
    </section>
    <section className={styles.panel}>
      <h2>Organize the catalogue</h2>
      <label>Section<select value={active.id} onChange={event => {
        const id = event.target.value
        guard(() => setActiveId(id), 'rename-section')
      }}>
        {genres.map(genre => <option key={genre.id} value={genre.id}>{genre.label}</option>)}
      </select></label>
      <StudioForm key={active.id} id="rename-section" save={data => {
        const label = field(data, 'label')
        return save(current => ({ ...current, genres: studioGenres(current).map(genre => genre.id === active.id ? { ...genre, label } : genre) }))
      }}>
        <label>Section name<input name="label" defaultValue={active.label} required /></label>
        <div className={styles.actions}>
          <button type="submit">Rename section</button>
          <button type="button" disabled={genres.indexOf(active) === 0} onClick={() => void save({ ...catalogue, genres: reorder(genres, genres.indexOf(active), genres.indexOf(active) - 1) })}>Move section up</button>
          <button type="button" disabled={genres.indexOf(active) === genres.length - 1} onClick={() => void save({ ...catalogue, genres: reorder(genres, genres.indexOf(active), genres.indexOf(active) + 1) })}>Move section down</button>
        </div>
      </StudioForm>
      {books.length ? <ol className={styles.list}>{books.map((book, index) => <li key={book.id}>
        <strong>{book.title}</strong> <span>{book.author}</span>
        <div className={styles.actions}>
          <button type="button" disabled={index === 0} onClick={() => moveBook(book, -1)} aria-label={'Move ' + book.title + ' up'}>↑</button>
          <button type="button" disabled={index === books.length - 1} onClick={() => moveBook(book, 1)} aria-label={'Move ' + book.title + ' down'}>↓</button>
          <select aria-label={'Move ' + book.title + ' to another section'} value="" onChange={event => {
            const genreId = event.target.value
            if (genreId) void save({ ...catalogue, genres, managedSectionIds: manage(active.id, genreId), books: [...catalogue.books.filter(entry => entry.id !== book.id), { ...book, genreId }] })
          }}>
            <option value="">Move to section…</option>
            {genres.filter(genre => genre.id !== active.id).map(genre => <option key={genre.id} value={genre.id}>{genre.label}</option>)}
          </select>
        </div>
      </li>)}</ol> : <p>No catalogue books in this section yet.</p>}
    </section>
  </div>
}
