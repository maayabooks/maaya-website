import { useId, useRef, useState } from 'react'
import { publicPath } from '../lib/site-url'
import { StudioImageField } from './StudioImageField'
import styles from './Studio.module.css'

type Result = { id: string; title: string; author: string; thumbnail: string }
const api = publicPath('/api/studio/google-books')
const imageTypes = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

async function googleBooks<T>(params: Record<string, string>): Promise<T> {
  const response = await fetch(api + '?' + new URLSearchParams(params))
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}

export function BookCoverField({ image, initialQuery, onImporting }: {
  image?: string
  initialQuery?: string
  onImporting: (busy: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const searchId = useId()
  const [preview, setPreview] = useState('')
  const [query, setQuery] = useState(initialQuery ?? '')
  const [results, setResults] = useState<Result[]>()
  const [pending, setPending] = useState<'search' | 'import'>()
  const [message, setMessage] = useState('')

  async function search() {
    if (!query.trim() || pending) return
    const term = query.trim()
    const isbn = term.replace(/[ -]/g, '')
    const q = /^(?:\d{13}|\d{9}[\dXx])$/.test(isbn) ? 'isbn:' + isbn : term
    setPending('search')
    setResults(undefined)
    setMessage('')
    try {
      const { books } = await googleBooks<{ books: Result[] }>({ q })
      setResults(books)
      if (!books.length) setMessage('Google Books found no covers for that search. You can upload your own.')
    } catch (error) {
      setMessage(error instanceof Error && error.message.startsWith('Google Books') ? error.message : 'Google Books search is unavailable. You can still upload your own cover.')
    } finally {
      setPending(undefined)
    }
  }

  async function selectCover(result: Result) {
    const field = input.current
    if (!field || pending) return
    const previousFile = field.files?.[0]
    setPending('import')
    onImporting(true)
    setMessage('')
    try {
      const { base64, extension } = await googleBooks<{ base64: string; extension: keyof typeof imageTypes }>({ volume: result.id })
      if (!field.isConnected || field.files?.[0] !== previousFile) return
      const bytes = Uint8Array.from(atob(base64), byte => byte.charCodeAt(0))
      const transfer = new DataTransfer()
      transfer.items.add(new File([bytes], 'google-books-' + result.id + '.' + extension, { type: imageTypes[extension] }))
      field.files = transfer.files
      field.dispatchEvent(new Event('change', { bubbles: true }))
      setMessage('Google Books cover selected.')
    } catch {
      setMessage('This Google Books cover couldn’t be imported. Choose another result or upload your own.')
    } finally {
      setPending(undefined)
      onImporting(false)
    }
  }

  return <div className={styles.bookCoverPicker}>
    <strong>Book cover</strong>
    <StudioImageField name="bookCover" label="Book cover" image={preview || image} onPreview={setPreview} inputRef={input} />
    <details>
      <summary>Find a cover on Google Books</summary>
      <label htmlFor={searchId}>Title, author or ISBN</label>
      <div className={styles.bookCoverSearch}>
        <input id={searchId} type="search" maxLength={200} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter') { event.preventDefault(); void search() }
        }} />
        <button type="button" disabled={!!pending || !query.trim()} onClick={() => void search()}>Search</button>
      </div>
      {(pending || message) && <p role="status">{pending === 'search' ? 'Searching Google Books…' : pending === 'import' ? 'Importing cover…' : message}</p>}
      {!!results?.length && <ul className={styles.bookCoverResults} aria-label="Google Books cover results">
        {results.map(result => <li key={result.id}>
          <img src={result.thumbnail} alt={'Cover of ' + result.title} referrerPolicy="no-referrer" width="40" height="58" />
          <span><strong>{result.title}</strong><br />{result.author}</span>
          <button type="button" aria-label={'Use cover for ' + result.title} disabled={!!pending} onClick={() => void selectCover(result)}>Use cover</button>
        </li>)}
      </ul>}
    </details>
  </div>
}
