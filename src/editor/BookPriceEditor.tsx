import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { PriceTable } from '../components/BookPrice'
import { homeCategories } from '../home-categories'
import { homeShelfPicks } from '../home-shelf-picks'
import type { Snapshot } from './model'

export function BookPriceEditor({ snapshot, onClose, onSaved }: {
  snapshot: Snapshot
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const catalog = snapshot.content.catalog as { books: { id: number; title: string; author: string }[]; bookPrices?: PriceTable }
  const [id, setId] = useState('')
  const [amount, setAmount] = useState('')
  const [offer, setOffer] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const originalPrice = catalog.bookPrices?.[id]
  const updatedPrice = amount === '' ? null : Math.round(Number(amount) * 100)
  const updatedOffer = offer === '' ? null : Math.round(Number(offer) * 100)
  const unchanged = updatedPrice === (originalPrice?.amountPaise ?? null) && updatedOffer === (originalPrice?.offerPaise ?? null)

  useEffect(() => {
    const element = dialog.current
    const previous = document.activeElement as HTMLElement | null
    element?.showModal()
    return () => { element?.close(); previous?.focus() }
  }, [])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!id || saving) return
    if (updatedOffer !== null && (updatedPrice === null || updatedOffer >= updatedPrice)) {
      setError('Enter an offer price below the regular price.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/__editor/api/book-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Editor-Token': snapshot.token },
        body: JSON.stringify({ revisions: snapshot.revisions, bookPrice: { id, amountPaise: updatedPrice, offerPaise: updatedOffer } }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not save the price.')
      await onSaved()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save the price.')
    } finally {
      setSaving(false)
    }
  }

  return <dialog ref={dialog} className="editor-panel book-price-editor" aria-labelledby="book-price-editor-title" onCancel={event => { event.preventDefault(); if (!saving) onClose() }}>
    <form onSubmit={save}>
      <h2 id="book-price-editor-title">Book prices</h2>
      <label htmlFor="price-book">Book</label>
      <select id="price-book" required disabled={saving} value={id} onChange={event => {
        const selected = event.target.value
        const price = catalog.bookPrices?.[selected]
        setId(selected)
        setAmount(price ? String(price.amountPaise / 100) : '')
        setOffer(price?.offerPaise ? String(price.offerPaise / 100) : '')
        setError('')
      }}>
        <option value="">Choose a book…</option>
        {homeCategories.filter(category => homeShelfPicks[category.id].length).map(category => <optgroup key={category.id} label={category.label}>
          {homeShelfPicks[category.id].map(book => <option key={book.id} value={book.id}>{book.title} · {book.author}</option>)}
        </optgroup>)}
        <optgroup label="Catalogue books">{catalog.books.map(book => <option key={book.id} value={book.id}>{book.title} · {book.author}</option>)}</optgroup>
      </select>
      <label htmlFor="price-amount">Regular price (₹)</label>
      <input id="price-amount" type="number" inputMode="decimal" min="0.01" max="9999999.99" step="0.01" disabled={!id || saving} value={amount} onChange={event => { setAmount(event.target.value); if (!event.target.value) setOffer('') }} aria-describedby="price-help" />
      <label htmlFor="price-offer">Offer price (₹)</label>
      <input id="price-offer" type="number" inputMode="decimal" min="0.01" max="9999999.99" step="0.01" disabled={!amount || saving} value={offer} onChange={event => setOffer(event.target.value)} aria-describedby="price-help" />
      <small id="price-help">Leave either price blank to remove it. An offer price must be below the regular price.</small>
      {error && <p role="alert">{error}</p>}
      <div className="editor-create-buttons">
        <button type="button" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="editor-save" disabled={!id || saving || unchanged}>{saving ? 'Saving…' : 'Save price'}</button>
      </div>
    </form>
  </dialog>
}
