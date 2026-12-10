import Router, { useRouter } from 'next/router'
import { SiteLink as Link } from './components/SiteLink'
import { Overlay } from './components/Overlay'
import { memo, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Menu, Copy, MessageCircle, Mail, ShoppingCart } from 'lucide-react'
import { ThemeToggle } from './components/ThemeToggle'
import { BookshopLogo } from './components/BookshopLogo'
import { books, publisherBookDetails, type Book } from './books'
import { Cover } from './Cover'
import { FeaturedJournal } from './components/FeaturedJournal'
import { OurStory } from './components/OurStory'
import { BookContactLinks } from './components/BookContactLinks'
import { JournalArticleView } from './components/JournalArticleView'
import { JournalIndex } from './components/JournalIndex'
import { categories, collectionCategories, type BookCategory } from './categories'
import { Stationery } from './components/Stationery'
import { HomeBooks } from './components/HomeBooks'
import { PublisherCover } from './components/PublisherCover'
import { BookPrice } from './components/BookPrice'
import { AddToCartButton, BookshelfContents, BookshelfContext, type ShelfBook, type ShelfBookId } from './components/Bookshelf'
import { HomeScenes } from './components/HomeScenes'
import { ShopContents } from './components/ShopContents'
import { BookshopTrustStrip, ShopHighlights } from './components/StorefrontExtras'
import { getHomeScenes, type SceneSettings } from './home-scenes'
import { homeShelfPicks, publisherBookWithDetails, type PublisherBook } from './home-shelf-picks'
import { ShopInfo, ShopFooterDetails } from './components/ShopInfo'
import { articles } from './editorial'
import { site, home, pages, ui, format } from './content'
import { buildAvailabilityUrl, buildEmailAvailabilityUrl, buildCategoryInquiryUrls, buildShelfInquiryUrls } from './lib/availability'
import { observeScrollReveals } from './lib/scroll-reveal'
import { publicPath } from './lib/site-url'

const navigate = (path: string) => { void Router.push(path, undefined, { scroll: false }) }
function readStorage<T,>(key: string, fallback: T, validate: (value: unknown) => value is T): T {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) || 'null'); return validate(value) ? value : fallback } catch { return fallback }
}
const fade = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: .22 } }
const withBrand = (text: string) => format(text, { brand: site.brand.name })
const shelfBooks = new Map<ShelfBookId, ShelfBook>([...books, ...Object.values(homeShelfPicks).flat().map(book => publisherBookWithDetails(book, publisherBookDetails))].map(book => [book.id, book]))
function Page({ children, route, previousRoute }: { children: ReactNode; route: string; previousRoute: RefObject<string | null> }) {
  const pageRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const homePage = route === '/'
  const collectionPage = route === '/collection'
  const editorialPage = route === '/about' || route === '/journal' || route.startsWith('/journal/')
  const stickyHeader = collectionPage || editorialPage
  useLayoutEffect(() => {
    const anchor = window.location.hash.slice(1)
    const target = anchor ? document.getElementById(anchor) : null
    // BrowseBooks owns category navigation; do not compete with its scroll.
    if (!anchor.startsWith('category-')) {
      if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
    }
    if (previousRoute.current !== null && previousRoute.current !== route) pageRef.current?.focus({ preventScroll: true })
    previousRoute.current = route
  }, [previousRoute, route])
  useLayoutEffect(() => {
    if (!reduced && pageRef.current) return observeScrollReveals(pageRef.current, { keepVisible: !editorialPage, staggerMs: editorialPage ? 95 : undefined })
  }, [editorialPage, reduced])
  return <div
    ref={pageRef}
    id="page-content"
    className={homePage ? 'home-page' : undefined}
    data-sticky-header={stickyHeader ? '' : undefined}
    tabIndex={-1}
  >{children}</div>
}
function PageHeading({ label, title, text }: { label: string; title: string; text?: string }) {
  return <div className="page-heading"><div className="eyebrow">{label}</div><h1>{title}</h1>{text && <p>{text}</p>}</div>
}
const sceneSettings = (home as { scenes?: SceneSettings }).scenes
const homepageScenes = getHomeScenes(sceneSettings, categories)
const collection: { title: string; eyebrow?: string; linkLabel: string; featuredBookIds?: number[] } = home.collection

function BookstoreApp({ route = '/' }: { route?: string }) {
  const router = useRouter()
  useEffect(() => {
    if (window.location.hash.startsWith('#/')) void router.replace(window.location.hash.slice(1))
  }, [router])
  const reduced = useReducedMotion()
  const footerRef = useRef<HTMLElement>(null)
  const previousRoute = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (!reduced && footerRef.current) return observeScrollReveals(footerRef.current, { targets: ':scope > *', keepVisible: true })
  }, [reduced])
  const [theme, setTheme] = useState<'light' | 'dark'>('dark')
  const [saved, setSaved] = useState<ShelfBookId[]>([])
  const [bookshelfOpen, setBookshelfOpen] = useState(false)
  const [storageReady, setStorageReady] = useState(false)
  useEffect(() => {
    setTheme(readStorage('dog-ear-theme', 'dark', (v): v is 'light' | 'dark' => v === 'light' || v === 'dark'))
    setSaved(readStorage('dog-ear-shelf', [], (value): value is ShelfBookId[] => Array.isArray(value) && value.every(id => typeof id === 'string' || typeof id === 'number')))
    setStorageReady(true)
  }, [])
  const [preview, setPreview] = useState<{ book: Book | PublisherBook; fromShelf: boolean } | null>(null)
  const setSelected = (book: Book | PublisherBook | null) => setPreview(book ? { book, fromShelf: false } : null)
  const [shelfCategory, setShelfCategory] = useState(homepageScenes[0].id)
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const savedBooks = [...new Set(saved)].flatMap(id => shelfBooks.get(id) ?? [])
  const cartLabel = `Cart, ${savedBooks.length} ${savedBooks.length === 1 ? 'book' : 'books'}`
  const addToCart = (id: ShelfBookId) => {
    setSaved(current => current.includes(id) ? current : [...current, id])
    setToast('Book added to cart')
  }
  const removeFromCart = (id: ShelfBookId) => {
    setSaved(current => current.filter(savedId => savedId !== id))
    setToast('Book removed from cart')
  }
  useEffect(() => {
    if (!storageReady) return
    try { localStorage.setItem('dog-ear-shelf', JSON.stringify(saved)) } catch { /* Session state remains available. */ }
  }, [saved, storageReady])
  useEffect(() => {
    if (!storageReady) return
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141414' : site.metadata.themeColor)
    try { localStorage.setItem('dog-ear-theme', JSON.stringify(theme)) } catch { /* Session state remains available. */ }
  }, [theme, storageReady])
  useEffect(() => { if (toast) { const timer = window.setTimeout(() => setToast(''), 3000); return () => clearTimeout(timer) } }, [toast])
  useEffect(() => {
    const title = books.find(book => route === `/book/${book.id}`)?.title
      ?? articles.find(article => route === `/journal/${article.slug}`)?.title
      ?? ({ '/collection': pages.collection.title, '/journal': pages.journal.title, '/stationery': 'Maaya Stationery', '/about': pages.about.title } as Record<string, string>)[route]
      ?? pages.notFound.title
    document.title = route === '/' ? site.metadata.title : `${site.brand.name} — ${title}`
  }, [route])
  const go = (path: string) => { setMenuOpen(false); setBookshelfOpen(false); setSelected(null); navigate(path) }
  const nav = site.navigation.filter(item => !['/reading-lists', '/bookshelf'].some(path => item.href.startsWith(path)))
  const headerNav = [{ href: '/', label: ui.common.home }, ...nav.filter(item => item.href !== '/')]
  const scrollToHomeTop = (event: MouseEvent<HTMLAnchorElement>) => {
    if (route === '/' && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
    }
  }
  const grid = (items: Book[]) => <BookGrid items={items} onPreview={setSelected} />
  const book = route.startsWith('/book/') ? books.find(b => String(b.id) === route.split('/')[2]) : undefined
  const article = articles.find(a => route === `/journal/${a.slug}`)
  const browseBestsellers = (id: string) => {
    setShelfCategory(id)
    document.getElementById('best-sellers-title')?.focus({ preventScroll: true })
    document.getElementById('best-sellers')?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
  }
  let content: ReactNode
  if (route === '/') content = <>
    <HomeScenes settings={sceneSettings} categories={categories} onBrowse={browseBestsellers} onShelfSync={setShelfCategory} />
    <BookshopTrustStrip />
    <ShopContents />
    <HomeBooks activeId={shelfCategory} shelfCategories={homepageScenes} onCategoryChange={setShelfCategory} onPreview={book => setPreview({ book, fromShelf: true })} featuredBookIds={collection.featuredBookIds} eyebrow={collection.eyebrow} title={collection.title} catalogueLabel={collection.linkLabel} />
    <FeaturedJournal />
    <ShopInfo homeLayout />
    <ShopHighlights shop="bookshop" />
  </>
  else if (route === '/collection') content = <BrowseBooks onPreview={setSelected} />
  else if (route === '/journal') content = <><PageHeading label={pages.journal.label} title={pages.journal.title} /><JournalIndex /></>
  else if (article) content = <JournalArticleView article={article} imageSrc={article.image && { src: publicPath('/' + article.image.path), alt: article.image.alt }} />
  else if (route === '/about') content = <OurStory />
  else if (book) content = <><Link className="back-button" href={`/collection#category-${book.genreId}`}><ArrowLeft size={15} />{ui.book.back}</Link><section className="full-book"><div className={`full-book-art stage-${book.style}`}><Cover book={book} /><span>{ui.book.artCaption}</span></div><div className="full-book-copy"><div className="eyebrow">{[book.genre, book.year].filter(Boolean).join(' · ')}</div><h1 lang={book.primaryLanguage.id} dir={book.primaryLanguage.direction}>{book.title}</h1><p className="full-author">{format(ui.common.byAuthor, { author: book.author })}</p>{book.description && <p>{book.description}</p>}{book.note && <blockquote>{book.note}</blockquote>}<BookPrice bookId={book.id} /><BookInquiry book={book} /><button className="text-button" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setToast(ui.feedback.linkCopied) } catch { setToast(ui.feedback.copyFallback) } }}><Copy size={15} />{ui.book.share}</button><dl className="book-facts"><div><dt>{ui.book.facts.author}</dt><dd>{book.author}</dd></div>{book.year && <div><dt>{ui.book.facts.published}</dt><dd>{book.year}</dd></div>}<div><dt>{ui.book.facts.genre}</dt><dd>{book.genre}</dd></div>{book.languageLabel && <div><dt>{ui.book.facts.language}</dt><dd>{book.languageLabel}</dd></div>}</dl><p className="edition-note">{withBrand(ui.book.editionNote)}</p></div></section><section className="related"><div className="eyebrow">{ui.book.relatedLabel}</div><h2>{ui.book.relatedTitle}</h2>{grid(books.filter(b => b.id !== book.id).slice(0, 3))}</section></>
  else content = <div className="empty-state"><BookOpen size={40} /><h1>{pages.notFound.title}</h1><p>{pages.notFound.text}</p><Link href="/collection" className="primary-button">{pages.notFound.linkLabel}<ArrowRight size={16} /></Link></div>
  return <BookshelfContext.Provider value={{ saved, add: addToCart, remove: removeFromCart }}><MotionConfig reducedMotion="user" transition={{ duration: reduced ? 0 : .24 }}>
    <Link className="skip-link" href="#page-content" onClick={e => { e.preventDefault(); document.getElementById('page-content')?.focus() }}>{ui.accessibility.skipContent}</Link>
    <header className="header">
      <button className="icon-button mobile-menu-button" aria-label={ui.accessibility.openNavigation} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
      <Link href="/" className="wordmark" aria-label={site.brand.homeLabel} onClick={scrollToHomeTop}><BookshopLogo /></Link><nav aria-label={ui.accessibility.mainNavigation}>{headerNav.map(({ href, label }) => <Link key={href} href={href} aria-current={(href === '/' ? route === '/' : route.startsWith(href)) ? 'page' : undefined} onClick={href === '/' ? scrollToHomeTop : undefined}>{label}</Link>)}</nav><div className="header-actions">
      <button type="button" className="bookshelf-trigger icon-button" aria-label={cartLabel} aria-haspopup="dialog" onClick={() => setBookshelfOpen(true)}><ShoppingCart size={19} aria-hidden="true" /><span className="bookshelf-trigger-label">Cart</span>{' '}<span className="bookshelf-count" aria-hidden="true">{savedBooks.length}</span></button>
      <ThemeToggle className="icon-button theme-toggle" theme={theme} label={theme === 'light' ? ui.accessibility.switchToDark : ui.accessibility.switchToLight} onToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')} />
    </div></header>
    <main>
      <Page key={route} route={route} previousRoute={previousRoute}>{content}</Page>
    </main>
    <footer className="expanded-footer" ref={footerRef}><div><Link href="/" className="wordmark" aria-label={site.brand.homeLabel}><BookshopLogo /></Link><p>{site.footer.tagline}</p></div><div className="footer-links">{nav.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}</div><ShopFooterDetails /><div className="footer-bottom"><span>© {new Date().getFullYear()} {site.brand.name}</span><span>{site.footer.note}</span><button onClick={() => {
      window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
      document.querySelector<HTMLElement>('.skip-link')?.focus({ preventScroll: true })
    }}>{site.footer.backToTop}</button></div></footer>
    <AnimatePresence>
      {bookshelfOpen && <Overlay key="bookshelf" title="Cart" close={() => setBookshelfOpen(false)} drawer>
        <BookshelfContents books={savedBooks} onPreview={setSelected} onClose={() => setBookshelfOpen(false)} />
      </Overlay>}
      {preview && <Overlay key="book-preview" title={preview.book.title} close={() => setPreview(null)} bookPreview>
        <BookPreview book={preview.book} fromShelf={preview.fromShelf} onVisit={id => go(`/book/${id}`)} />
      </Overlay>}
      {menuOpen && <Overlay key="menu" title={ui.accessibility.navigation} close={() => setMenuOpen(false)}><div className="mobile-menu"><div className="eyebrow">{ui.menu.eyebrow}</div>{headerNav.map(({ href, label }) => <Link key={href} href={href} onClick={event => { setMenuOpen(false); if (href === '/') scrollToHomeTop(event) }}>{label}<ArrowRight size={20} /></Link>)}</div></Overlay>}
    </AnimatePresence>
    <div className="toast-region" role="status" aria-live="polite"><AnimatePresence>{toast && <motion.div key={toast} className="toast" {...fade}><Check size={16} />{toast}</motion.div>}</AnimatePresence></div>
  </MotionConfig></BookshelfContext.Provider>
}

type BookActions = { onPreview: (book: Book | PublisherBook) => void }
const BookGrid = memo(function BookGrid({ items, onPreview, catalogueCard = false }: BookActions & { items: (Book | PublisherBook)[]; catalogueCard?: boolean }) {
  return <div className="book-grid">{items.map((book, index) => {
    const publisherBook = 'coverFile' in book
    return <article className="book-card" key={book.id}>
      <div className={`book-stage stage-${publisherBook ? 'small' : book.style}`}>
        <div className="book-preview">
          {publisherBook ? <PublisherCover book={book} className="publisher-catalogue-cover" /> : <Cover book={book} />}
          <button type="button" className="book-preview-trigger" aria-haspopup="dialog"
            aria-label={format(ui.accessibility.previewBook, { title: book.title })} onClick={() => onPreview(book)} />
        </div>
        {!catalogueCard && <>
          <span className="preview-hint">{ui.book.previewHint}<ArrowRight size={13} /></span>
          <AddToCartButton book={book} compact />
        </>}
      </div>
      {!catalogueCard && <div className="book-meta"><span>{!publisherBook && book.genre}</span><span>{String(index + 1).padStart(2, '0')}</span></div>}
      {publisherBook
        ? <button type="button" className="book-title publisher-catalogue-title" aria-haspopup="dialog" onClick={() => onPreview(book)}>{book.title}</button>
        : <Link href={`/book/${book.id}`} prefetch={catalogueCard ? false : undefined} className="book-title" lang={book.primaryLanguage.id} dir={book.primaryLanguage.direction}>{book.title}</Link>}
      <p className="author">{book.author}</p>
      {!publisherBook && <>
        {!catalogueCard && book.languageLabel && <span className="book-language">{book.languageLabel}</span>}
        {book.note && <p className="book-note">{book.note}</p>}
      </>}
      <BookPrice bookId={book.id} />
      {catalogueCard && <CatalogueBookActions book={book} />}
    </article>
  })}</div>
})

function CatalogueBookActions({ book }: { book: Book | PublisherBook }) {
  const { whatsapp, email } = buildShelfInquiryUrls(book)
  return <div className="catalogue-book-actions">
    <AddToCartButton book={book} />
    <BookContactLinks title={book.title} whatsapp={whatsapp} email={email} />
  </div>
}
function CategoryInquiry({ category }: { category: BookCategory }) {
  const contact = buildCategoryInquiryUrls(category.label)
  return <div className="category-inquiry" role="group" aria-label={`Enquire about ${category.label}`}>
    <div className="category-inquiry-copy">
      <h3>More {category.label.toLowerCase()}?</h3>
      <p>Ask us about availability and prices.</p>
    </div>
    <div className="category-inquiry-actions">
      {contact.whatsapp && <Link className="primary-button" href={contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Ask about ${category.label} on WhatsApp`}><MessageCircle size={17} aria-hidden="true" /><span>WhatsApp</span></Link>}
      {contact.email && <Link className="catalogue-contact-button" href={contact.email} aria-label={`Email about ${category.label}`}><Mail size={17} aria-hidden="true" /><span>Email</span></Link>}
      {!contact.whatsapp && !contact.email && <Link className="catalogue-contact-button" href="/about#shop-info" aria-label="Contact the shop"><MessageCircle size={17} aria-hidden="true" /><span>Contact the shop</span></Link>}
    </div>
  </div>
}

function CategoryPicker({ activeId, choose, close }: { activeId: string; choose: (id: string) => void; close: () => void }) {
  return <Overlay title="Choose a category" close={close}>
    <div className="category-picker">
      <h2>Choose a category</h2>
      <ul>{categories.map(category => <li key={category.id}>
        <button type="button" aria-pressed={activeId === category.id} data-dialog-initial-focus={activeId === category.id ? "" : undefined} onClick={event => {
          event.currentTarget.closest('dialog')?.close()
          choose(category.id)
        }}>
          {category.label}{activeId === category.id && <Check size={16} aria-hidden="true" />}
        </button>
      </li>)}</ul>
    </div>
  </Overlay>
}
const collectionLoadMargin = 600

function BrowseBooks({ onPreview }: BookActions) {
  const categories = collectionCategories
  const [loaded, setLoaded] = useState(() => new Set([categories[0].id]))
  const reduced = useReducedMotion()
  const [activeId, setActiveId] = useState(categories[0].id)
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
  const headingRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLElement>(null)
  const navigationTarget = useRef<{ id: string; moving: boolean } | null>(null)
  const settleTimer = useRef(0)
  const sections = useRef(new Map<string, HTMLElement>())
  const nearby = useRef(new Set<string>())
  const category = categories.find(item => item.id === activeId) ?? categories[0]
  const index = categories.indexOf(category)
  const loadCategories = useCallback((ids: readonly string[]) => {
    setLoaded(previous => ids.every(id => previous.has(id)) ? previous : new Set([...previous, ...ids]))
  }, [])
  const settleNavigation = useCallback(() => {
    const target = navigationTarget.current
    if (!target?.moving) return
    target.moving = false
    const section = sections.current.get(target.id)
    const before = section?.getBoundingClientRect().top
    flushSync(() => loadCategories([...nearby.current]))
    // Preserve the destination if a nearby shelf above it just expanded.
    if (section && before !== undefined) {
      const shift = section.getBoundingClientRect().top - before
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' })
    }
  }, [loadCategories])
  const scheduleSettlement = useCallback(() => {
    window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(settleNavigation, 180)
  }, [settleNavigation])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = entry.target.id.slice('category-'.length)
        if (entry.isIntersecting) nearby.current.add(id)
        else nearby.current.delete(id)
      }
      if (!navigationTarget.current?.moving) {
        const visible = [...nearby.current]
        startTransition(() => loadCategories(visible))
      }
    }, { rootMargin: `${collectionLoadMargin}px 0px` })
    for (const section of sections.current.values()) observer.observe(section)
    return () => observer.disconnect()
  }, [loadCategories])

  useEffect(() => {
    let frame = 0
    const syncHash = () => {
      const hash = window.location.hash
      if (!hash.startsWith('#category-')) {
        if (!hash) navigationTarget.current = null
        return
      }
      const id = hash.slice('#category-'.length)
      const section = sections.current.get(id)
      if (!section || navigationTarget.current?.id === id) return
      const target = { id, moving: true }
      navigationTarget.current = target
      setActiveId(id)
      loadCategories([id])
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        if (navigationTarget.current !== target) return
        section.scrollIntoView({ behavior: 'instant', block: 'start' })
        scheduleSettlement()
      })
    }
    syncHash()
    window.addEventListener('hashchange', syncHash)
    window.addEventListener('popstate', syncHash)
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('hashchange', syncHash); window.removeEventListener('popstate', syncHash) }
  }, [loadCategories, scheduleSettlement])

  useEffect(() => {
    let frame = 0
    const trackCategory = () => {
      frame = 0
      if (!headingRef.current) return
      const moving = navigationTarget.current?.moving
      if (typeof IntersectionObserver === 'undefined' && !moving) {
        const visible = [...sections.current].filter(([, section]) => {
          const rect = section.getBoundingClientRect()
          return rect.height > 0 && rect.bottom >= -collectionLoadMargin && rect.top <= innerHeight + collectionLoadMargin
        }).map(([id]) => id)
        startTransition(() => loadCategories(visible))
      }
      // Keep an explicit category selection through smooth scrolling and any shelf layout changes.
      if (navigationTarget.current) return
      const boundary = headingRef.current.getBoundingClientRect().bottom + 28
      let current = categories[0].id
      let measured = false
      for (const item of categories) {
        const rect = sections.current.get(item.id)?.getBoundingClientRect()
        if (!rect || !rect.height) continue
        measured = true
        if (rect.top <= boundary) current = item.id
      }
      if (measured) setActiveId(current)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(trackCategory)
      if (navigationTarget.current?.moving) scheduleSettlement()
    }
    const interruptNavigation = () => {
      if (!navigationTarget.current) return
      window.clearTimeout(settleTimer.current)
      navigationTarget.current = null
      startTransition(() => loadCategories([...nearby.current]))
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab' && event.target instanceof Element && event.target.closest('.browse-category')) {
        interruptNavigation()
        return
      }
      if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, [contenteditable]') && event.key === ' ') return
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) interruptNavigation()
    }
    const onScrollEnd = (event: Event) => { if (event.target === document || event.target === window) { window.clearTimeout(settleTimer.current); settleNavigation() } }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('wheel', interruptNavigation, { passive: true })
    window.addEventListener('touchstart', interruptNavigation, { passive: true })
    window.addEventListener('pointerdown', interruptNavigation, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scrollend', onScrollEnd)
    return () => {
      window.cancelAnimationFrame(frame); window.clearTimeout(settleTimer.current)
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll)
      window.removeEventListener('wheel', interruptNavigation); window.removeEventListener('touchstart', interruptNavigation)
      window.removeEventListener('pointerdown', interruptNavigation); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('scrollend', onScrollEnd)
    }
  }, [categories, loadCategories, scheduleSettlement, settleNavigation])
  useEffect(() => {
    const menu = menuRef.current
    const link = menu?.querySelector<HTMLElement>('[aria-current]')
    if (!menu || !link) return
    const bounds = menu.getBoundingClientRect(), active = link.getBoundingClientRect()
    if (active.top < bounds.top || active.bottom > bounds.bottom) menu.scrollTo({ top: menu.scrollTop + active.top - bounds.top - menu.clientHeight / 2 + active.height / 2, behavior: 'instant' })
  }, [activeId])
  const choose = (id: string) => {
    navigationTarget.current = { id, moving: true }
    setActiveId(id)
    // Materialize only the destination before scrolling to its anchor.
    if (!loaded.has(id)) flushSync(() => loadCategories([id]))
    const hash = `#category-${id}`
    if (window.location.hash !== hash) window.history.pushState(window.history.state, '', hash)
    sections.current.get(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
    scheduleSettlement()
  }
  return <div className="browse-page">
    <header className="browse-heading"><div><div className="eyebrow">{pages.collection.label}</div><h1>A little curiosity.<br /><em>A good beginning.</em></h1></div><div className="browse-heading-note"><BookOpen size={24} strokeWidth={1.2} /><p>A few favourites from each corner of the bookshop. Keep scrolling, follow a curiosity, or ask us for a recommendation.</p><span className="browse-scroll-cue">SCROLL TO EXPLORE<ArrowRight size={14} /></span></div></header>
    <div className="browse-layout">
      <aside className="browse-sidebar">
        <div className="browse-menu-heading"><span className="eyebrow">THE CATEGORIES</span><span>{categories.length}</span></div>
        <nav ref={menuRef} className="category-menu" aria-label="Book categories">
          {categories.map((item, i) => <a href={`#category-${item.id}`} key={item.id} aria-current={activeId === item.id ? 'true' : undefined} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            choose(item.id)
          }}>
            <span>{String(i + 1).padStart(2, '0')}</span><span>{item.label}</span><ArrowRight size={15} aria-hidden="true" />
          </a>)}
        </nav>
      </aside>
      <div className="browse-stream">
        <div className="browse-pinned-heading category-section-heading" ref={headingRef}>
          <div className="category-heading-copy">
            <div className="eyebrow">{String(index + 1).padStart(2, '0')} / {categories.length} CATEGORIES</div>
            <h2 id="active-category-title" aria-live="polite"><span className="typewriter-title" key={category.id}>{category.label}<span className="typewriter-caret" aria-hidden="true" /></span></h2>
            <p>{category.description}</p>
            <button type="button" className="mobile-category-menu" aria-label={`Choose a category, current category ${category.label}`}
              aria-haspopup="dialog" aria-expanded={categoryPickerOpen} onClick={() => setCategoryPickerOpen(true)}>
              <span>Choose a category</span><ChevronDown size={21} aria-hidden="true" />
            </button>
          </div>
          <CategoryInquiry category={category} />
        </div>
        {categories.map((item, i) => <section className="browse-category" id={`category-${item.id}`} aria-labelledby={`category-label-${item.id}`} key={item.id}
          ref={element => { if (element) sections.current.set(item.id, element); else sections.current.delete(item.id) }}>
          <h3 className="category-section-marker" id={`category-label-${item.id}`}><span>{String(i + 1).padStart(2, '0')}</span>{item.label}<span>THE PICKS</span></h3>
          {loaded.has(item.id) ? <div className="browse-selection"><BookGrid items={item.books} onPreview={onPreview} catalogueCard /></div>
            : <div className="browse-selection-placeholder" aria-hidden="true" style={{
              '--browse-rows-wide': Math.ceil(item.books.length / 3),
              '--browse-rows-compact': Math.ceil(item.books.length / 2),
            } as CSSProperties} />}
        </section>)}
      </div>
    </div>
    {categoryPickerOpen && <CategoryPicker activeId={activeId} close={() => setCategoryPickerOpen(false)} choose={id => {
      setCategoryPickerOpen(false)
      choose(id)
    }} />}
  </div>
}
function BookPreview({ book, fromShelf, onVisit }: { book: Book | PublisherBook; fromShelf: boolean; onVisit: (id: number) => void }) {
  const catalogueBook = 'coverFile' in book ? null : book
  return <div className="book-detail">
    {'coverFile' in book
      ? <div className="detail-cover shelf-preview-stage"><PublisherCover book={book} /></div>
      : <div className={`detail-cover stage-${book.style}`}><Cover book={book} /></div>}
    <div className="detail-copy">
      {catalogueBook && <div className="eyebrow">{[catalogueBook.genre, catalogueBook.year, catalogueBook.languageLabel].filter(Boolean).join(' · ')}</div>}
      <h2 lang={catalogueBook?.primaryLanguage.id} dir={catalogueBook?.primaryLanguage.direction}>{book.title}</h2>
      <p className="detail-author">{format(ui.common.byAuthor, { author: book.author })}</p>
      {book.description && <p>{book.description}</p>}
      {catalogueBook?.note && <blockquote>“{catalogueBook.note}”</blockquote>}
      <BookPrice bookId={book.id} />
      <BookInquiry book={book} fromShelf={fromShelf} inPreview />
      {catalogueBook && <button className="text-button" onClick={() => onVisit(catalogueBook.id)}>{ui.book.visit}<ArrowRight size={16} /></button>}
    </div>
  </div>
}

function BookInquiry({ book, fromShelf = false, inPreview = false }: { book: Book | PublisherBook; fromShelf?: boolean; inPreview?: boolean }) {
  const { whatsapp, email } = fromShelf || 'coverFile' in book
    ? buildShelfInquiryUrls(book)
    : { whatsapp: buildAvailabilityUrl([book]), email: buildEmailAvailabilityUrl([book]) }
  const enquiryClass = inPreview ? 'text-button' : 'primary-button'
  return <div className={inPreview ? 'book-enquiry-actions preview-book-enquiry' : 'book-enquiry-actions'}>
    {inPreview && <>
      <AddToCartButton book={book} descriptionId="book-preview-stock-note" />
      <p className="preview-stock-note" id="book-preview-stock-note">Availability and pricing depend on current stock.</p>
    </>}
    <div className="book-enquiry-primary">
      {whatsapp
        ? <Link className={enquiryClass} href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} />Ask about this book<ArrowRight size={16} /></Link>
        : email
          ? <Link className={enquiryClass} href={email}><Mail size={15} />Enquire by email</Link>
          : <Link className={enquiryClass} href="/about#shop-info">Contact the bookshop<ArrowRight size={16} /></Link>}
      {!inPreview && <AddToCartButton book={book} compact={!whatsapp && !email} />}
      {inPreview && whatsapp && email && <Link className="text-button" href={email}><Mail size={15} />Enquire by email</Link>}
    </div>
    {!inPreview && whatsapp && email && <Link className="text-button" href={email}><Mail size={15} />Enquire by email</Link>}
  </div>
}
export default function App(props: Parameters<typeof BookstoreApp>[0]) {
  return props.route === '/stationery' ? <Stationery /> : <BookstoreApp {...props} />
}
