import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, BookOpen, MapPin, NotebookPen, Pencil, Pause, Play, Quote, Star, Truck } from 'lucide-react'
import { site, stationery } from '../content'
import { publicPath } from '../lib/site-url'
import { shopReviews } from '../shop-reviews'
import { SiteLink as Link } from './SiteLink'

const trustItems = [
  { Icon: BookOpen, label: 'Handpicked books' },
  { Icon: MapPin, label: 'Chennai bookshop' },
  { Icon: Truck, label: 'Courier delivery available' },
]

export function ShoppingInfoStrip({ shop, label, items }: {
  shop: 'bookshop' | 'stationery'; label: string; items: { label: string; icon: ReactNode }[]
}) {
  const [stopped, setStopped] = useState(false)
  const id = useId()
  return <div className={shop === 'bookshop' ? 'bookshop-trust' : 'stationery-strip'}>
    <div className="shopping-info-strip" data-stopped={stopped}>
      <div className="shopping-info-viewport" id={id}>
        <div className="shopping-info-track">
          {[false, true].map(duplicate => <ul key={String(duplicate)} role="list" aria-label={duplicate ? undefined : label} aria-hidden={duplicate || undefined}>
            {items.map(({ label, icon }) => <li key={label}>{icon}<span>{label}</span></li>)}
          </ul>)}
        </div>
      </div>
      <button className="shopping-info-motion" type="button" aria-controls={id}
        aria-label={stopped ? 'Start scrolling shopping information' : 'Stop scrolling shopping information'}
        onClick={() => setStopped(value => !value)}>
        {stopped ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
      </button>
    </div>
  </div>
}

export function BookshopTrustStrip() {
  return <ShoppingInfoStrip shop="bookshop" label={`About shopping at ${site.brand.name}`}
    items={trustItems.map(({ Icon, label }) => ({ label, icon: <Icon size={19} strokeWidth={1.6} aria-hidden="true" /> }))} />
}

export function ShopHighlights({ shop }: { shop: keyof typeof shopReviews }) {
  const fromBookshop = shop === 'bookshop'
  const reviews = shopReviews[shop]
  const [current, setCurrent] = useState(0)
  const reviewSection = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  const [motionAllowed, setMotionAllowed] = useState(false)
  const [tabVisible, setTabVisible] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [paused, setPaused] = useState(false)
  const rotating = reviews.length > 1 && visible && tabVisible && motionAllowed && !hovered && !focused && !paused
  const moveReview = (direction: number) => setCurrent(index => (index + direction + reviews.length) % reviews.length)

  useEffect(() => {
    const section = reviewSection.current
    if (!section || reviews.length < 2) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 })
    observer.observe(section)
    return () => observer.disconnect()
  }, [reviews.length])

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setMotionAllowed(!reducedMotion.matches)
      setTabVisible(!document.hidden)
    }
    update()
    reducedMotion.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      reducedMotion.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useEffect(() => {
    if (!rotating) return
    const timer = window.setTimeout(() => setCurrent(index => (index + 1) % reviews.length), 6500)
    return () => window.clearTimeout(timer)
  }, [current, reviews.length, rotating])

  const teaser = fromBookshop ? stationery.promo : {
    eyebrow: 'MEET OUR SISTER SHOP',
    title: `Find your next read at ${site.brand.name}.`,
    text: 'Browse handpicked books for school, travel and the quiet hours in between.',
    link: `Visit ${site.brand.name} Bookshop`,
  }

  const teaserDetails = fromBookshop
    ? 'Explore notebooks, pens and creative supplies for the classroom, office and home.'
    : 'Explore fiction, travel and nature, plus college guides and exam books.'

  return <div className={`shop-highlights shop-highlights--${shop}`}>
    <section ref={reviewSection} className="shop-reviews" aria-labelledby="customer-reviews-title" data-scroll-reveal
      onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(true) }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <Quote size={27} className="shop-reviews-icon" strokeWidth={1.4} aria-hidden="true" />
      <h2 id="customer-reviews-title">{fromBookshop ? 'What readers say' : 'What our customers say'}</h2>
      {reviews.length ? <>
        <div className="shop-reviews-list" aria-live={rotating ? "off" : "polite"}>
          {reviews.map(({ quote, name, rating, sample }, index) => <figure key={`${name}:${quote}`} aria-hidden={index !== current}>
            <div className="shop-review-stars" role="img" aria-label={rating + ' out of 5 stars'}>
              {Array.from({ length: 5 }, (_, star) => <Star size={16} key={star} fill={star < rating ? 'currentColor' : 'none'} aria-hidden="true" />)}
            </div>
            <blockquote>{quote}</blockquote>
            <figcaption>{name}{sample && <span className="shop-review-sample">Sample review</span>}</figcaption>
          </figure>)}
        </div>
        {reviews.length > 1 && <div className="shop-reviews-controls" role="group" aria-label="Review carousel controls">
          <button type="button" aria-label="Previous review" onClick={() => moveReview(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <span>{current + 1} / {reviews.length}</span>
          <button type="button" aria-label="Next review" onClick={() => moveReview(1)}><ChevronRight size={18} aria-hidden="true" /></button>
          {motionAllowed && <button type="button" aria-label={paused ? "Play reviews" : "Pause reviews"} onClick={() => setPaused(value => !value)}>
            {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
          </button>}
        </div>}
      </> : <p>Customer reviews will appear here once available.</p>}
    </section>
    <section className="shop-teaser" aria-labelledby="shop-teaser-title" data-scroll-reveal>
      <div className="shop-teaser-copy">
        <div className="eyebrow">{teaser.eyebrow}</div>
        <h2 id="shop-teaser-title">{teaser.title}</h2>
        <p>{teaser.text}</p>
        <p>{teaserDetails}</p>
        <Link href={fromBookshop ? '/stationery' : '/'} className="shop-teaser-link">{teaser.link}<ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
      {fromBookshop
        ? <div className="shop-teaser-stationery-art" aria-hidden="true"><NotebookPen strokeWidth={1.15} /><Pencil strokeWidth={1.15} /></div>
        : <img className="shop-teaser-book-art" src={publicPath('/assets/maaya-shop-counter.webp')} alt="" loading="lazy" decoding="async" />}
    </section>
  </div>
}
