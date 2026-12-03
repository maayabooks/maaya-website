import { Mail, MessageCircle, ShoppingCart, X } from 'lucide-react'
import { createContext, useContext, useRef } from 'react'
import type { Book } from '../books'
import type { PublisherBook } from '../home-shelf-picks'
import { format, inquiry, ui } from '../content'
import { Cover } from '../Cover'
import { buildAvailabilityUrl, buildEmailAvailabilityUrl } from '../lib/availability'
import { BookPrice } from './BookPrice'
import { PublisherCover } from './PublisherCover'
import { SiteLink as Link } from './SiteLink'

export type ShelfBook = Book | PublisherBook
export type ShelfBookId = ShelfBook['id']
export const BookshelfContext = createContext<{ saved: ShelfBookId[]; add: (id: ShelfBookId) => void; remove: (id: ShelfBookId) => void } | null>(null)

export function AddToCartButton({ book, compact = false, descriptionId }: { book: ShelfBook; compact?: boolean; descriptionId?: string }) {
  const cart = useContext(BookshelfContext)
  if (!cart) return null
  const added = cart.saved.includes(book.id)
  const label = (added ? 'In cart: ' : 'Add to cart: ') + book.title
  return <button type="button" className={'add-to-cart' + (compact ? ' add-to-cart-compact' : '')}
    aria-label={label} aria-disabled={added} aria-describedby={descriptionId} title={label}
    onClick={() => { if (!added) cart.add(book.id) }}>
    {compact ? <ShoppingCart size={18} aria-hidden="true" /> : added ? 'In cart' : 'Add to cart'}
  </button>
}

export function BookshelfContents({ books, onPreview, onClose }: { books: ShelfBook[]; onPreview: (book: ShelfBook) => void; onClose: () => void }) {
  const cart = useContext(BookshelfContext)
  const heading = useRef<HTMLHeadingElement>(null)
  const availability = books.map(book => 'coverFile' in book ? { ...book, languageLabel: 'English' } : book)
  const whatsapp = buildAvailabilityUrl(availability)
  const email = buildEmailAvailabilityUrl(availability)
  return <div className="bookshelf-content">
    <header className="bookshelf-heading">
      <h2 ref={heading} tabIndex={-1}>Cart</h2>
      {books.length > 0 && <p>{books.length} {books.length === 1 ? 'book' : 'books'} · {ui.shelf.deviceLabel}</p>}
    </header>
    {books.length ? <>
      <ul className="bookshelf-list">
        {books.map(book => <li key={book.id} className="bookshelf-row">
          <div className="bookshelf-book">
            {'coverFile' in book ? <PublisherCover book={book} /> : <Cover book={book} />}
            <span><strong>{book.title}</strong><small>{book.author}</small></span>
            <button type="button" className="book-preview-trigger" onClick={() => onPreview(book)}
              aria-haspopup="dialog" aria-label={format(ui.accessibility.previewBook, { title: book.title })} />
          </div>
          <button type="button" className="bookshelf-remove icon-button" aria-label={'Remove from cart: ' + book.title} onClick={() => { heading.current?.focus({ preventScroll: true }); cart?.remove(book.id) }}><X size={17} aria-hidden="true" /></button>
          <BookPrice bookId={book.id} />
        </li>)}
      </ul>
      <div className="bookshelf-enquiry">
        <p id="cart-enquiry-note">Online ordering is currently unavailable. We offer courier delivery across Tamil Nadu. Enquire about the books in your cart using the options below.</p>
        <div className="bookshelf-actions" aria-describedby="cart-enquiry-note" role="group" aria-label="Enquire about your cart">
          {whatsapp && <Link className="primary-button" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true" />{inquiry.ui.button}</Link>}
          {email && <Link className="primary-button" href={email}><Mail size={17} aria-hidden="true" />{inquiry.ui.emailButton}</Link>}
          {!whatsapp && !email && <Link className="primary-button" href="/about#shop-info" onClick={onClose}>Contact the bookshop</Link>}
        </div>
      </div>
    </> : <div className="bookshelf-empty">
      <ShoppingCart size={28} aria-hidden="true" />
      <h3>Your cart is empty</h3>
      <p>Add books to your cart to enquire about them together.</p>
      <Link href="/collection" className="primary-button" onClick={onClose}>{ui.common.collection}</Link>
    </div>}
  </div>
}
