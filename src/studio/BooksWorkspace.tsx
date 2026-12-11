import { ChevronDown, GripVertical, Pencil, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState, type DragEvent, type PointerEvent, type ReactNode } from 'react'
import { Cover } from '../Cover'
import { unknownBookLanguage } from '../books'
import { PublisherCover } from '../components/PublisherCover'
import type { PriceTable } from '../components/BookPrice'
import type { PublisherBook } from '../home-shelf-picks'
import { booksInCollectionOrder, categoryBooks, collectionGenres } from '../collection-categories'
import { publicPath } from '../lib/site-url'
import { cachedCoverUrl } from '../lib/cover-cache'
import coverManifest from '../../public/book-covers/manifest.json'
import { field, slugPattern, suggestedSlug, type BookCoverUpload, type Catalogue } from './types'
import { BookCoverField } from './BookCoverField'
import { readImage } from './StudioImageField'
import { StudioForm, useStudioDrafts } from './StudioForm'
import styles from './Studio.module.css'

type Book = Catalogue['books'][number]
type CollectionBook = Book | PublisherBook
type SaveCatalogue = (update: Catalogue | ((current: Catalogue) => Catalogue), upload?: BookCoverUpload[]) => Promise<boolean>

export function BooksWorkspace({ catalogue, save }: { catalogue: Catalogue; save: SaveCatalogue }) {
  const [creating, setCreating] = useState<'book' | 'category' | null>(null)
  const { guard } = useStudioDrafts()

  return <>
    <div className={styles.bookWorkspaceHeading}>
      <h1>Books</h1>
      <div className={styles.bookWorkspaceModes} role="group" aria-label="Create catalogue content">
        <button type="button" aria-haspopup="dialog" onClick={() => guard(() => setCreating('category'))}>New category</button>
        <button type="button" aria-haspopup="dialog" onClick={() => guard(() => setCreating('book'))}><Plus size={16} aria-hidden="true" />New book</button>
      </div>
    </div>
    <OrganizeBooks catalogue={catalogue} save={save} />
    {creating === 'book' && <BookEditorDialog catalogue={catalogue} close={() => setCreating(null)} save={save} />}
    {creating === 'category' && <CreateCategoryDialog catalogue={catalogue} close={() => setCreating(null)} save={save} />}
  </>
}

function moveItem<T>(items: readonly T[], from: number, to: number) {
  const reordered = [...items]
  const [item] = reordered.splice(from, 1)
  reordered.splice(to, 0, item)
  return reordered
}

function useDragOrder(move: (from: number, to: number) => void) {
  const from = useRef<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const reset = () => { from.current = null; setOver(null) }

  const drop = (index: number) => {
    if (from.current !== null && index >= 0 && from.current !== index) move(from.current, index)
    reset()
  }

  function rowAtPointer(event: PointerEvent<HTMLButtonElement>) {
    const list = event.currentTarget.closest('li')?.parentElement
    const row = document.elementFromPoint(event.clientX, event.clientY)?.closest('li')
    return list && row ? Array.from(list.children).indexOf(row) : -1
  }

  return (index: number, title: string, count: number) => ({
    row: {
      draggable: true,
      'data-drag-over': over === index || undefined,
      onDragStart: (event: DragEvent<HTMLLIElement>) => {
        from.current = index
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', String(index))
      },
      onDragOver: (event: DragEvent<HTMLLIElement>) => {
        if (from.current === null) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setOver(index)
      },
      onDragLeave: (event: DragEvent<HTMLLIElement>) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setOver(null)
      },
      onDragEnd: reset,
      onDrop: (event: DragEvent<HTMLLIElement>) => {
        if (from.current === null) return
        event.preventDefault()
        drop(index)
      },
    },
    handle: <button type="button" className={styles.bookDragHandle} aria-label={'Reorder ' + title}
      aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder or use arrow keys"
      onKeyDown={event => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
        event.preventDefault()
        const target = index + (event.key === 'ArrowUp' ? -1 : 1)
        if (target >= 0 && target < count) move(index, target)
      }}
      onPointerDown={event => {
        if (event.pointerType === 'mouse' || !event.isPrimary) return
        from.current = index
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
        const target = rowAtPointer(event)
        setOver(target < 0 ? null : target)
      }}
      onPointerUp={event => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) drop(rowAtPointer(event))
      }}
      onPointerCancel={reset}>
      <GripVertical size={17} aria-hidden="true" />
    </button>,
  })
}

function withBookCategory(catalogue: Catalogue, book: CollectionBook, from: string, to: string): Catalogue {
  const order = catalogue.collectionBookOrder?.[from]
  const updated = {
    ...catalogue,
    genres: collectionGenres(catalogue.genres),
    ...(order && { collectionBookOrder: { ...catalogue.collectionBookOrder, [from]: order.filter(id => id !== String(book.id)) } }),
  }
  if ('coverFile' in book) return {
    ...updated, publisherBookCategories: { ...catalogue.publisherBookCategories, [book.id]: to },
  }
  return {
    ...updated,
    managedSectionIds: [...new Set([...(catalogue.managedSectionIds ?? []), from, to])],
    books: [...catalogue.books.filter(entry => entry.id !== book.id), { ...book, genreId: to }],
  }
}

function OrganizeBooks({ catalogue, save }: { catalogue: Catalogue; save: SaveCatalogue }) {
  const { guard, track } = useStudioDrafts()
  const [categoryOrder, setCategoryOrder] = useState<Catalogue['genres']>()
  const [bookOrder, setBookOrder] = useState<string[]>()
  const allGenres = collectionGenres(catalogue.genres)
  const genres = categoryOrder ? booksInCollectionOrder(allGenres, categoryOrder.map(({ id }) => id)) : allGenres
  const [activeId, setActiveId] = useState(genres[0].id)
  const [renaming, setRenaming] = useState(false)
  const [editingBook, setEditingBook] = useState<CollectionBook | null>(null)
  const active = genres.find(genre => genre.id === activeId) ?? genres[0]
  const visibleBooks = booksInCollectionOrder(
    categoryBooks(active.id, catalogue.books, catalogue.managedSectionIds?.includes(active.id) ?? false, catalogue.publisherBookCategories, catalogue.publisherBookDetails),
    bookOrder ?? catalogue.collectionBookOrder?.[active.id],
  )
  async function saveCategories() {
    if (!categoryOrder) return true
    const saved = await save(current => ({
      ...current, genres: booksInCollectionOrder(collectionGenres(current.genres), categoryOrder.map(({ id }) => id)),
    }))
    if (saved) setCategoryOrder(undefined)
    return saved
  }
  async function saveBooks() {
    if (!bookOrder) return true
    const saved = await save(current => ({
      ...current, collectionBookOrder: { ...current.collectionBookOrder, [active.id]: bookOrder },
    }))
    if (saved) setBookOrder(undefined)
    return saved
  }
  useEffect(() => {
    track('category-order', categoryOrder ? Object.assign(() => saveCategories, { discard: () => setCategoryOrder(undefined) }) : null)
    track('book-order', bookOrder ? Object.assign(() => saveBooks, { discard: () => setBookOrder(undefined) }) : null)
    return () => { track('category-order', null); track('book-order', null) }
  })
  const moveCategory = (from: number, to: number) => setCategoryOrder(moveItem(genres, from, to))
  const moveBook = (from: number, to: number) => {
    const ids = visibleBooks.map(entry => String(entry.id))
    setBookOrder(moveItem(ids, from, to))
  }
  const dragCategory = useDragOrder(moveCategory)
  const dragBook = useDragOrder(moveBook)

  return <div className={styles.bookOrganizer}>
    <section className={styles.panel} aria-labelledby="category-order-heading">
      <h2 id="category-order-heading">Category order</h2>
      <p className={styles.bookWorkspaceHint}>Drag categories into order. Select a category to arrange its books.</p>
      {categoryOrder && <div className={styles.actions}>
        <button type="button" onClick={() => setCategoryOrder(undefined)}>Cancel category order</button>
        <button type="button" onClick={() => void saveCategories()}>Save category order</button>
      </div>}
      <ol className={styles.bookOrderList + ' ' + styles.bookCategoryList} aria-label="Category order">
        {genres.map((genre, index) => {
          const drag = dragCategory(index, genre.label, genres.length)
          return <li key={genre.id} {...drag.row}>
            {drag.handle}
            <button type="button" className={styles.bookCategoryChoice} aria-pressed={active.id === genre.id}
              onClick={() => {
                if (active.id !== genre.id) guard(() => { setActiveId(genre.id); setRenaming(false) })
              }}>{genre.label}</button>
          </li>
        })}
      </ol>
    </section>
    <section className={styles.panel} aria-labelledby="book-order-heading">
      <div className={styles.bookCategoryHeading}>
        <h2 id="book-order-heading">{active.label}</h2>
        <button type="button" aria-label="Rename category" aria-expanded={renaming} title="Rename category" onClick={() => guard(() => setRenaming(!renaming), 'rename-section')}>
          <Pencil size={16} aria-hidden="true" />
        </button>
      </div>
      {renaming && <StudioForm key={active.id} id="rename-section" recoveryKey={'rename-section:' + active.id} save={async data => {
        const saved = await save(current => ({
          ...current,
          genres: collectionGenres(current.genres).map(genre => genre.id === active.id ? { ...genre, label: field(data, 'label') } : genre),
        }))
        if (saved) setRenaming(false)
        return saved
      }}>
        <label>Category name<input name="label" defaultValue={active.label} autoFocus required /></label>
        <button type="submit">Save name</button>
      </StudioForm>}
      <p className={styles.bookWorkspaceHint}>Drag books into the order they appear on Our Collection.</p>
      {bookOrder && <div className={styles.actions}>
        <button type="button" onClick={() => setBookOrder(undefined)}>Cancel book order</button>
        <button type="button" onClick={() => void saveBooks()}>Save book order</button>
      </div>}
      {visibleBooks.length ? <ol className={styles.bookOrderList} aria-label={active.label + ' book order'}>
        {visibleBooks.map((book, index) => {
          const drag = dragBook(index, book.title, visibleBooks.length)
          return <li key={book.id} {...drag.row}>
            {drag.handle}
            <BookOrderRow book={book} cover={catalogue.bookCoverImages?.[book.id]} languages={catalogue.languages} />
            <button type="button" className={styles.bookEditButton} aria-label={'Edit ' + book.title}
              aria-haspopup="dialog" onClick={() => guard(() => setEditingBook(book))}>Edit</button>
          </li>
        })}
      </ol> : <p>No books in this category yet.</p>}
    </section>
    {editingBook && <BookEditorDialog book={editingBook} categoryId={active.id} catalogue={catalogue} close={() => setEditingBook(null)} save={save} />}
  </div>
}

function BookOrderRow({ book, cover, languages }: { book: CollectionBook; cover?: string; languages: Catalogue['languages'] }) {
  return <>
    <div className={styles.bookOrderCover} aria-hidden="true">
      {'coverFile' in book ? <PublisherCover book={book} image={cover} /> : <Cover image={cover} book={{
        ...book, style: book.cover?.style ?? 'small', languageIds: book.languageIds ?? [],
        primaryLanguage: languages.find(language => language.id === book.languageIds?.[0]) ?? unknownBookLanguage,
      }} />}
    </div>
    <div className={styles.bookRowTitle}>
      <strong>{book.title}</strong><span>{book.author}</span>
    </div>
  </>
}

function BookDialog({ heading, className, busy, close, children }: {
  heading: string
  className: string
  busy: boolean
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    const previous = document.activeElement
    element?.showModal()
    return () => {
      element?.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  return <dialog ref={dialog} className={styles.dialog + ' ' + className} aria-labelledby="studio-book-dialog-heading" onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }}>
    <h2 id="studio-book-dialog-heading">{heading}</h2>
    {children}
  </dialog>
}

function BookCategoryField({ catalogue, categoryId }: { catalogue: Catalogue; categoryId?: string }) {
  const [selected, setSelected] = useState(categoryId)
  const id = useId()
  const picker = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  const genres = collectionGenres(catalogue.genres)
  useEffect(() => {
    const form = picker.current?.closest('form')
    const restored = () => setSelected(form?.querySelector<HTMLInputElement>('input[name="genre"]:checked')?.value)
    form?.addEventListener('studio-draft-restored', restored)
    return () => form?.removeEventListener('studio-draft-restored', restored)
  }, [])

  return <div className={styles.bookCategoryField}>
    <span id={id + '-label'}>Category</span>
    <details className={styles.bookCategoryPicker} ref={picker}>
      <summary ref={summary} className={styles.bookCategoryControl} aria-labelledby={id + '-label ' + id + '-value'}>
        <span id={id + '-value'}>{genres.find(genre => genre.id === selected)?.label ?? 'Choose a category'}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <fieldset onInvalid={() => { if (picker.current) picker.current.open = true }}>
        <legend className={styles.visuallyHidden}>Category</legend>
        {genres.map((genre, index) => <label key={genre.id}>
          <input type="radio" name="genre" value={genre.id} required={index === 0}
            checked={selected === genre.id} onChange={() => setSelected(genre.id)} onClick={event => {
              if (event.detail === 0 || !picker.current) return
              picker.current.open = false
              summary.current?.focus({ preventScroll: true })
            }} />
          {genre.label}
        </label>)}
      </fieldset>
    </details>
  </div>
}

function BookEditorDialog({ book, categoryId, catalogue, close, save }: {
  book?: CollectionBook
  categoryId?: string
  catalogue: Catalogue
  close: () => void
  save: SaveCatalogue
}) {
  const [busy, setBusy] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const { guard } = useStudioDrafts()
  const formId = book ? 'edit-book' : 'add-book'
  const requestClose = () => guard(close, formId)
  const price = book && catalogue.bookPrices?.[book.id]
  const storedImage = book && catalogue.bookCoverImages?.[book.id]
  const image = storedImage ? publicPath('/' + storedImage)
    : book && ('coverFile' in book
      ? publicPath('/assets/home-covers/' + book.coverFile)
      : cachedCoverUrl({ ...book, languageIds: book.languageIds ?? [] }, coverManifest))

  return <BookDialog heading={book ? 'Edit book' : 'New book'} className={styles.bookEditorDialog} busy={busy} close={requestClose}>
    <StudioForm id={formId} recoveryKey={formId + ':' + (book?.id ?? 'new')} save={async data => {
      if (busy || importing) return false
      const amountPaise = Math.round(Number(field(data, 'price')) * 100)
      const offerPaise = Math.round(Number(field(data, 'offer')) * 100)
      if (offerPaise && offerPaise >= amountPaise) {
        setError(amountPaise ? 'Enter a regular price higher than the offer price.' : 'Enter a regular price before adding an offer.')
        return false
      }
      setBusy(true)
      setError('')
      const id = book?.id ?? Math.max(0, ...catalogue.books.map(entry => entry.id)) + 1
      const file = data.get('bookCover')
      let upload: BookCoverUpload[] | undefined
      try {
        if (file instanceof File && file.size) upload = [{ target: 'book-cover', bookId: String(id), base64: await readImage(file) }]
      } catch {
        setBusy(false)
        setError('This cover file couldn’t be read. Choose it again or try another image.')
        return false
      }
      const saved = await save(current => {
        const fields = { title: field(data, 'title'), author: field(data, 'author'), description: field(data, 'description') || undefined }
        const genreId = field(data, 'genre')
        const updated = book && categoryId && categoryId !== genreId
          ? withBookCategory(current, book, categoryId, genreId) : current
        const bookPrices: PriceTable = { ...current.bookPrices }
        if (amountPaise) bookPrices[id] = { amountPaise, ...(offerPaise && { offerPaise }) }
        else delete bookPrices[id]
        if (book && 'coverFile' in book) return {
          ...updated, bookPrices,
          publisherBookDetails: { ...updated.publisherBookDetails, [book.id]: fields },
        }
        if (book) return { ...updated, bookPrices, books: updated.books.map(entry => entry.id === id ? { ...entry, ...fields } : entry) }
        return {
          ...current, bookPrices, genres: collectionGenres(current.genres),
          managedSectionIds: [...new Set([...(current.managedSectionIds ?? []), genreId])],
          books: [...current.books, { id: Number(id), genreId, ...fields }],
        }
      }, upload)
      if (saved) close()
      else {
        setBusy(false)
        setError('The book could not be saved. Please try again.')
      }
      return saved
    }}>
      <label>Title<input name="title" defaultValue={book?.title} required /></label>
      <label>Author<input name="author" defaultValue={book?.author} required /></label>
      <BookCategoryField catalogue={catalogue} categoryId={categoryId} />
      <BookCoverField image={image} initialQuery={book?.title} onImporting={setImporting} />
      <label>Description (optional)<textarea name="description" defaultValue={book?.description} rows={3} /></label>
      <div className={styles.formPair}>
        <label>Price (₹)<input name="price" type="number" min="0.01" max="9999999.99" step="0.01" defaultValue={price && price.amountPaise / 100} /></label>
        <label>Offer price (₹)<input name="offer" type="number" min="0.01" max="9999999.99" step="0.01" defaultValue={price?.offerPaise && price.offerPaise / 100} /></label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" disabled={busy || importing} onClick={requestClose}>Cancel</button>
        <button type="submit" disabled={busy || importing}>{book ? 'Save changes' : 'Create book'}</button>
      </div>
    </StudioForm>
  </BookDialog>
}

function CreateCategoryDialog({ catalogue, close, save }: { catalogue: Catalogue; close: () => void; save: SaveCatalogue }) {
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [addressError, setAddressError] = useState(false)
  const { guard } = useStudioDrafts()
  const requestClose = () => guard(close, 'add-category')

  return <BookDialog heading="New category" className={styles.bookEditorDialog} busy={busy} close={requestClose}>
    <StudioForm id="add-category" onDraft={data => setName(field(data, 'newLabel'))} save={async data => {
      if (busy) return false
      const id = field(data, 'newId') || suggestedSlug(field(data, 'newLabel'), 'category')
      if (collectionGenres(catalogue.genres).some(genre => genre.id === id)) {
        setAddressError(true)
        return false
      }
      setAddressError(false)
      setBusy(true)
      setError('')
      const saved = await save(current => ({
        ...current, genres: [...collectionGenres(current.genres), { id, label: field(data, 'newLabel') }],
      }))
      if (saved) close()
      else {
        setBusy(false)
        setError('The category could not be saved. Your edits are still here.')
      }
      return saved
    }}>
      <label>Category name<input name="newLabel" required onChange={() => setAddressError(false)} /></label>
      <details open={addressError || undefined}>
        <summary>Category address {name && <span>/{suggestedSlug(name, 'category')}</span>}</summary>
        <label>Custom category address<input name="newId" pattern={slugPattern} maxLength={60} placeholder={suggestedSlug(name, 'category')} aria-describedby={addressError ? 'category-address-error' : undefined} aria-invalid={addressError || undefined} onChange={() => setAddressError(false)} /></label>
        {addressError && <p id="category-address-error" role="alert">This category address is already in use. Choose a different address.</p>}
      </details>
      {error && <p role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" disabled={busy} onClick={requestClose}>Cancel</button>
        <button type="submit" disabled={busy}>Create category</button>
      </div>
    </StudioForm>
  </BookDialog>
}
