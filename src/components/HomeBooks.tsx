import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { books, publisherBookDetails, findBook, type Book } from '../books'
import { categories } from '../categories'
import { type HomeCategoryId } from '../home-categories'
import { homeShelfPicks, publisherBookWithDetails, type PublisherBook } from '../home-shelf-picks'
import { format, ui } from '../content'
import { buildShelfInquiryUrls } from '../lib/availability'
import { observeScrollReveals } from '../lib/scroll-reveal'
import { Cover } from '../Cover'
import { PublisherCover } from './PublisherCover'
import { BookPrice, hasBookPrice } from './BookPrice'
import { BookContactLinks } from './BookContactLinks'
import { AddToCartButton } from './Bookshelf'
import { SiteLink as Link } from './SiteLink'

const relatedPicks: Partial<Record<string, number>> = { fiction: 62, travel: 20, nature: 10 }

export function HomeBooks({ activeId, shelfCategories, onCategoryChange, onPreview, featuredBookIds = [], eyebrow, title = 'Bestsellers', catalogueLabel }: {
  activeId: string
  shelfCategories: readonly { id: string; label: string }[]
  onCategoryChange: (id: string) => void
  onPreview: (book: Book | PublisherBook) => void
  featuredBookIds?: number[]
  eyebrow?: string
  title?: string
  catalogueLabel: string
}) {
  const category = shelfCategories.find(item => item.id === activeId) ?? shelfCategories[0]
  const catalogueCategory = categories.find(item => item.id === activeId)
  const matching = books.filter(book => book.genreId === activeId)
  const featured = featuredBookIds.flatMap(id => matching.find(book => book.id === id) ?? [])
  const relatedId = relatedPicks[activeId]
  const related = relatedId && !matching.some(book => book.id === relatedId) ? findBook(relatedId) : undefined
  const picks = [...featured, ...(catalogueCategory?.books ?? []), ...matching, ...(homeShelfPicks[activeId as HomeCategoryId] ?? []).map(book => publisherBookWithDetails(book, publisherBookDetails)), ...(related ? [related] : [])]
  const shelf = [...new Map(picks.map(book => [book.id, book])).values()].slice(0, 6)
  const showPrices = shelf.every(book => hasBookPrice(book.id))
  const track = useRef<HTMLUListElement>(null)
  const [available, setAvailable] = useState({ previous: false, next: false })

  useLayoutEffect(() => {
    if (track.current) return observeScrollReveals(track.current, { targets: ':scope > li', staggerMs: 110 })
  }, [category.id, shelf.length])

  useEffect(() => {
    const element = track.current
    if (!element) return
    const updateControls = () => {
      const previous = element.scrollLeft > 2
      const next = element.scrollLeft + element.clientWidth < element.scrollWidth - 2
      setAvailable(current => current.previous === previous && current.next === next ? current : { previous, next })
    }
    updateControls()
    element.addEventListener('scroll', updateControls, { passive: true })
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateControls)
    resize?.observe(element)
    return () => { element.removeEventListener('scroll', updateControls); resize?.disconnect() }
  }, [activeId, shelf.length])

  const moveShelf = (direction: -1 | 1) => {
    const element = track.current
    const book = element?.firstElementChild
    if (!element || !book) return
    element.scrollBy({ left: direction * book.getBoundingClientRect().width, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return <section id="best-sellers" className="home-best-sellers home-section" aria-labelledby="best-sellers-title">
    <div className="home-section-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2 id="best-sellers-title" tabIndex={-1}>{title === 'Best sellers' ? 'Bestsellers' : title}</h2>
      </div>
      <Link className="home-inline-link" href="/collection">{catalogueLabel}</Link>
    </div>
    <div className="best-seller-layout">
      <div className="best-seller-categories" role="group" aria-label="Bestseller categories">
        {shelfCategories.map(item => <button type="button" key={item.id} aria-pressed={item.id === category.id} onClick={() => onCategoryChange(item.id)}>{item.label}</button>)}
      </div>
      <div className="best-seller-shelf">
        <div className="best-seller-shelf-heading">
          <h3 id="best-seller-category" aria-live="polite">{category.label}</h3>
          <div className="shelf-carousel-controls" role="group" aria-label="Bookshelf controls">
            <button type="button" aria-label="Previous books" aria-controls="best-seller-track" disabled={!available.previous} onClick={() => moveShelf(-1)}><ChevronLeft size={19} aria-hidden="true" /></button>
            <button type="button" aria-label="Next books" aria-controls="best-seller-track" disabled={!available.next} onClick={() => moveShelf(1)}><ChevronRight size={19} aria-hidden="true" /></button>
          </div>
        </div>
        {shelf.length ? <ul key={category.id} id="best-seller-track" className="best-seller-track" data-show-prices={showPrices} ref={track} tabIndex={0} aria-labelledby="best-seller-category" style={{ '--shelf-count': shelf.length } as CSSProperties} onKeyDown={event => {
          if (event.target !== event.currentTarget || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
          event.preventDefault()
          moveShelf(event.key === 'ArrowLeft' ? -1 : 1)
        }}>{shelf.map(book => {
          const { whatsapp, email } = buildShelfInquiryUrls(book)
          const label = <div className="best-seller-book-label"><strong lang={'primaryLanguage' in book ? book.primaryLanguage.id : 'en'} dir={'primaryLanguage' in book ? book.primaryLanguage.direction : 'ltr'} title={book.title}>{book.title}</strong><span title={book.author}>{book.author}</span></div>
          return <li key={book.id}>
            <div className="best-seller-book">
              <div className="best-seller-book-stage">{'coverFile' in book
                ? <PublisherCover book={book} className="best-seller-publisher-cover" />
                : <Cover book={book} />}</div>
              {label}
              <button type="button" className="book-preview-trigger" aria-label={format(ui.accessibility.previewBook, { title: book.title })}
                aria-haspopup="dialog" onClick={() => onPreview(book)} />
            </div>
            {showPrices && <div className="best-seller-price"><BookPrice bookId={book.id} /></div>}
            {whatsapp || email ? <div className="best-seller-actions">
              <AddToCartButton book={book} />
              <div className="best-seller-contact">
                <BookContactLinks title={book.title} whatsapp={whatsapp} email={email} />
              </div>
            </div> : <AddToCartButton book={book} compact />}
          </li>
        })}</ul> : <p>No titles are listed in this category yet.</p>}
      </div>
    </div>
  </section>
}
