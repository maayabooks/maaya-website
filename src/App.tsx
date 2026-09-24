import Router, { useRouter } from 'next/router'
import { SiteLink as Link } from './components/SiteLink'
import { memo, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, MotionConfig, useIsPresent, useMotionValue, useReducedMotion, type MotionStyle, type MotionValue } from 'motion/react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, X, Moon, Sun, Menu, Copy, MessageCircle, Mail, Phone, Search, ShoppingCart } from 'lucide-react'
import { books, findBook, type Book } from './books'
import { Cover } from './Cover'
import { TypewriterTitle } from './components/TypewriterTitle'
import { FeaturedJournal } from './components/FeaturedJournal'
import { JournalIndex } from './components/JournalIndex'
import { categories, type BookCategory } from './categories'
import { Stationery } from './components/Stationery'
import { HomeBooks } from './components/HomeBooks'
import { PublisherCover } from './components/PublisherCover'
import { BookPrice } from './components/BookPrice'
import { AddToCartButton, BookshelfContents, BookshelfContext, type ShelfBook, type ShelfBookId } from './components/Bookshelf'
import { HomeScenes } from './components/HomeScenes'
import { ShopContents } from './components/ShopContents'
import { getHomeScenes, type SceneSettings } from './home-scenes'
import { homeShelfPicks, type PublisherBook } from './home-shelf-picks'
import { ShopInfo, ShopChapters, ShopFooterDetails } from './components/ShopInfo'
import { articles } from './editorial'
import { site, home, about, pages, ui, format } from './content'
import { buildAvailabilityUrl, buildEmailAvailabilityUrl, buildCategoryInquiryUrls, buildShelfInquiryUrls } from './lib/availability'
import { observeScrollReveals } from './lib/scroll-reveal'
import { publicPath } from './lib/site-url'

const navigate = (path: string) => { void Router.push(path, undefined, { scroll: false }) }
function readStorage<T,>(key: string, fallback: T, validate: (value: unknown) => value is T): T {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) || 'null'); return validate(value) ? value : fallback } catch { return fallback }
}
const fade = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: .22 } }
const withBrand = (text: string) => format(text, { brand: site.brand.name })
const shelfBooks = new Map<ShelfBookId, ShelfBook>([...books, ...Object.values(homeShelfPicks).flat()].map(book => [book.id, book]))
function Lines({ lines }: { lines: string[] }) {
  return <>{lines.map((line, index) => <span key={index}>{index > 0 && <br />}{line}</span>)}</>
}
function Page({ children, homePage, stickyHeader, collectionOpacity }: { children: ReactNode; homePage: boolean; stickyHeader: boolean; collectionOpacity?: MotionValue<number> }) {
  const pageRef = useRef<HTMLDivElement>(null)
  const present = useIsPresent()
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    const anchor = window.location.hash.slice(1)
    const target = anchor ? document.getElementById(anchor) : null
    // BrowseBooks owns category navigation; do not compete with its scroll.
    if (!anchor.startsWith('category-')) {
      if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
    }
    pageRef.current?.focus({ preventScroll: true })
  }, [])
  useLayoutEffect(() => {
    if (!reduced && pageRef.current) return observeScrollReveals(pageRef.current, { keepVisible: Boolean(collectionOpacity) })
  }, [collectionOpacity, reduced])
  return <motion.div
    ref={pageRef}
    id="page-content"
    className={homePage ? 'home-page' : undefined}
    data-sticky-header={stickyHeader ? '' : undefined}
    tabIndex={-1}
    inert={!present}
    initial={homePage || reduced ? false : { opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: reduced ? 0 : .28, ease: 'easeInOut' }}
    onUpdate={collectionOpacity ? ({ opacity }) => {
      if (typeof opacity === 'number') collectionOpacity.set(opacity)
    } : undefined}
  >{children}</motion.div>
}
function PageHeading({ label, title, text }: { label: string; title: string; text?: string }) {
  return <div className="page-heading"><div className="eyebrow">{label}</div><h1>{title}</h1>{text && <p>{text}</p>}</div>
}
function Overlay({ children, title, close, bookPreview = false, drawer = false }: {
  children: ReactNode; title: string; close: () => void; bookPreview?: boolean; drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const present = useIsPresent()
  const reduced = useReducedMotion()
  useEffect(() => {
    const previous = document.activeElement as HTMLElement
    const element = ref.current
    element?.showModal()
    element?.querySelector<HTMLElement>('[data-dialog-initial-focus]')?.focus()
    return () => { element?.close(); if (previous?.isConnected) previous.focus({ preventScroll: true }) }
  }, [])
  const dialogClass = 'animated-dialog' + (bookPreview ? ' book-preview-dialog' : '') + (drawer ? ' bookshelf-drawer' : '') + (present ? '' : ' leaving')
  return <motion.dialog
    ref={ref}
    aria-label={title}
    className={dialogClass}
    initial={reduced ? false : drawer ? { opacity: 0, x: 38 } : { opacity: 0, y: 22, scale: bookPreview ? .965 : .98 }}
    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
    exit={{ opacity: 0, x: drawer && !reduced ? 38 : 0, y: drawer || reduced ? 0 : 14, scale: drawer || reduced ? 1 : .98, transition: { duration: reduced ? 0 : .2 } }}
    transition={bookPreview || drawer ? { duration: reduced ? 0 : .38, ease: [.22, 1, .36, 1] } : { duration: reduced ? 0 : .2 }}
    onKeyDown={e => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      close()
    }}
    onCancel={e => {
      e.preventDefault()
      const dialogs = document.querySelectorAll('dialog.animated-dialog[open]')
      if (dialogs[dialogs.length - 1] === e.currentTarget) close()
    }}
    onClick={e => {
      if (e.target !== ref.current) return
      const rect = e.currentTarget.getBoundingClientRect()
      if (!drawer || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close()
    }}
  >
    <button className="dialog-close icon-button" aria-label={ui.accessibility.closeDialog} onClick={close}><X size={22} /></button>
    {children}
  </motion.dialog>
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
  const collectionOpacity = useMotionValue(1)
  const previousRoute = useRef(route)
  useLayoutEffect(() => {
    if (route === '/collection' && previousRoute.current !== '/collection') collectionOpacity.set(reduced ? 1 : 0)
    previousRoute.current = route
  }, [route, reduced, collectionOpacity])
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
    <ShopContents />
    <HomeBooks activeId={shelfCategory} shelfCategories={homepageScenes} onCategoryChange={setShelfCategory} onPreview={book => setPreview({ book, fromShelf: true })} featuredBookIds={collection.featuredBookIds} eyebrow={collection.eyebrow} title={collection.title} catalogueLabel={collection.linkLabel} />
    <FeaturedJournal />
    <ShopInfo homeLayout />
  </>
  else if (route === '/collection') content = <BrowseBooks onPreview={setSelected} />
  else if (route === '/journal') content = <><PageHeading label={pages.journal.label} title={pages.journal.title} /><JournalIndex /></>
  else if (article) content = <article className="article-page"><Link className="back-button" href="/journal"><ArrowLeft size={15} />{ui.journal.back}</Link><PageHeading label={`${article.category} · ${article.time}`} title={article.title} text={article.intro} /><div className="article-byline"><span className="author-monogram">{site.brand.monogram}</span><span>{withBrand(ui.journal.byline)}<br /><small>{ui.journal.bylineNote}</small></span></div>{article.image && <img className="journal-article-photo" src={publicPath('/' + article.image.path)} alt={article.image.alt} />}<div className="article-body">{article.paragraphs.map((p, index) => <p key={index}>{p}</p>)}<span className="article-end" aria-hidden="true">✳</span></div><div className="article-companion"><div><div className="eyebrow">{ui.journal.companionLabel}</div><h3>{findBook(article.book).title}</h3><Link className="text-button" href={`/book/${article.book}`}>{ui.journal.companionLink}<ArrowRight size={16} /></Link></div><Cover book={findBook(article.book)} /></div></article>
  else if (route === '/about') content = <><PageHeading {...pages.about} /><div className="story-layout"><div className="story-art"><span>{site.brand.name}</span><BookOpen strokeWidth={.7} /><em><Lines lines={about.illustrationLines} /></em></div><div className="story-copy"><h2><Lines lines={about.story.title} /></h2>{about.story.paragraphs.map((p, index) => <p key={index}>{withBrand(p)}</p>)}<Link className="text-button" href="/collection">{about.story.linkLabel}<ArrowRight size={16} /></Link></div></div><ShopChapters /><div className="values-grid">{about.values.map(value => <div key={value.id}><span className="eyebrow">{value.id}</span><h3>{value.title}</h3><p>{value.text}</p></div>)}</div><ShopInfo detailed /><section className="faq"><div><div className="eyebrow">{about.faq.eyebrow}</div><h2>{about.faq.title}</h2></div><div>{about.faq.items.map(({ question, answer }) => <details key={question}><summary>{question}<span>+</span></summary><p>{withBrand(answer)}</p></details>)}</div></section></>
  else if (book) content = <><Link className="back-button" href={`/collection#category-${book.genreId}`}><ArrowLeft size={15} />{ui.book.back}</Link><section className="full-book"><div className={`full-book-art stage-${book.style}`}><Cover book={book} /><span>{ui.book.artCaption}</span></div><div className="full-book-copy"><div className="eyebrow">{book.genre} · {book.year}</div><h1 lang={book.primaryLanguage.id} dir={book.primaryLanguage.direction}>{book.title}</h1><p className="full-author">{format(ui.common.byAuthor, { author: book.author })}</p><p>{book.description}</p><blockquote>{book.note}</blockquote><BookPrice bookId={book.id} /><BookInquiry book={book} /><button className="text-button" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setToast(ui.feedback.linkCopied) } catch { setToast(ui.feedback.copyFallback) } }}><Copy size={15} />{ui.book.share}</button><dl className="book-facts"><div><dt>{ui.book.facts.author}</dt><dd>{book.author}</dd></div><div><dt>{ui.book.facts.published}</dt><dd>{book.year}</dd></div><div><dt>{ui.book.facts.genre}</dt><dd>{book.genre}</dd></div><div><dt>{ui.book.facts.language}</dt><dd>{book.languageLabel}</dd></div></dl><p className="edition-note">{withBrand(ui.book.editionNote)}</p></div></section><section className="related"><div className="eyebrow">{ui.book.relatedLabel}</div><h2>{ui.book.relatedTitle}</h2>{grid(books.filter(b => b.id !== book.id).slice(0, 3))}</section></>
  else content = <div className="empty-state"><BookOpen size={40} /><h1>{pages.notFound.title}</h1><p>{pages.notFound.text}</p><Link href="/collection" className="primary-button">{pages.notFound.linkLabel}<ArrowRight size={16} /></Link></div>
  return <BookshelfContext.Provider value={{ saved, add: addToCart, remove: removeFromCart }}><MotionConfig reducedMotion="user" transition={{ duration: reduced ? 0 : .24 }}>
    <Link className="skip-link" href="#page-content" onClick={e => { e.preventDefault(); document.getElementById('page-content')?.focus() }}>{ui.accessibility.skipContent}</Link>
    <motion.header className="header" style={{ '--collection-opacity': collectionOpacity } as MotionStyle}>
      <button className="icon-button mobile-menu-button" aria-label={ui.accessibility.openNavigation} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
      <Link href="/" className="wordmark" aria-label={site.brand.homeLabel} onClick={scrollToHomeTop}>{site.brand.name}<span className="logo-fold" /></Link><nav aria-label={ui.accessibility.mainNavigation}>{headerNav.map(({ href, label }) => <Link key={href} href={href} aria-current={(href === '/' ? route === '/' : route.startsWith(href)) ? 'page' : undefined} onClick={href === '/' ? scrollToHomeTop : undefined}>{label}</Link>)}</nav><div className="header-actions">
      <button type="button" className="bookshelf-trigger icon-button" aria-label={cartLabel} aria-haspopup="dialog" onClick={() => setBookshelfOpen(true)}><ShoppingCart size={19} aria-hidden="true" /><span className="bookshelf-trigger-label">Cart</span><span className="bookshelf-count" aria-hidden="true">{savedBooks.length}</span></button>
      <Link className="icon-button header-search" href="/collection" aria-label="Search the catalogue"><Search size={19} aria-hidden="true" /></Link>
      <button className="icon-button theme-toggle" aria-label={theme === 'light' ? ui.accessibility.switchToDark : ui.accessibility.switchToLight} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><AnimatePresence mode="wait" initial={false}><motion.span key={theme} initial={{ opacity: 0, rotate: -60 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 60 }}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</motion.span></AnimatePresence></button>
    </div></motion.header>
    <main>
      <AnimatePresence mode="wait" initial={false}>
        <Page key={route} homePage={route === '/'} stickyHeader={route === '/collection' || route === '/about' || route === '/journal' || route.startsWith('/journal/')} collectionOpacity={route === '/collection' ? collectionOpacity : undefined}>{content}</Page>
      </AnimatePresence>
    </main>
    <footer className="expanded-footer"><div><Link href="/" className="wordmark">{site.brand.name}<span className="logo-fold" /></Link><p>{site.footer.tagline}</p></div><div className="footer-links">{nav.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}</div><ShopFooterDetails /><div className="footer-bottom"><span>© {new Date().getFullYear()} {site.brand.name}</span><span>{site.footer.note}</span><button onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })}>{site.footer.backToTop}</button></div></footer>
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
  const reduced = useReducedMotion()
  return <div className="book-grid"><AnimatePresence mode="popLayout">{items.map((book, index) => {
    const publisherBook = 'coverFile' in book
    return <motion.article layout={!reduced} initial={false} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -6, transition: { duration: reduced ? 0 : .18, delay: 0 } }} transition={{ layout: { duration: reduced ? 0 : .25 } }} className="book-card" key={book.id}>
      <div className={`book-stage stage-${publisherBook ? 'small' : book.style}`}>
        <button className="book-preview" onClick={() => onPreview(book)} aria-label={format(ui.accessibility.previewBook, { title: book.title })}>
          {publisherBook ? <PublisherCover book={book} className="publisher-catalogue-cover" /> : <Cover book={book} />}
        </button>
        {!catalogueCard && <>
          <span className="preview-hint">{ui.book.previewHint}<ArrowRight size={13} /></span>
          <AddToCartButton book={book} compact />
        </>}
      </div>
      {!catalogueCard && <div className="book-meta"><span>{!publisherBook && book.genre}</span><span>{String(index + 1).padStart(2, '0')}</span></div>}
      {publisherBook
        ? <button type="button" className="book-title publisher-catalogue-title" aria-haspopup="dialog" onClick={() => onPreview(book)}>{book.title}</button>
        : <Link href={`/book/${book.id}`} className="book-title" lang={book.primaryLanguage.id} dir={book.primaryLanguage.direction}>{book.title}</Link>}
      <p className="author">{book.author}</p>
      {!publisherBook && <>
        {!catalogueCard && <span className="book-language">{book.languageLabel}</span>}
        <p className="book-note">{book.note}</p>
      </>}
      <BookPrice bookId={book.id} />
      {catalogueCard && <CatalogueBookActions book={book} />}
    </motion.article>
  })}</AnimatePresence></div>
})

function CatalogueBookActions({ book }: { book: Book | PublisherBook }) {
  const { whatsapp, email } = buildShelfInquiryUrls(book)
  return <div className="catalogue-book-actions">
    <AddToCartButton book={book} />
    {whatsapp && <Link className="catalogue-contact-button catalogue-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Enquire about ${book.title} on WhatsApp`}>
      <span className="catalogue-whatsapp-icon" aria-hidden="true"><MessageCircle size={18} /><Phone size={9} /></span>
    </Link>}
    {email && <Link className="catalogue-contact-button catalogue-email" href={email} aria-label={`Enquire about ${book.title} by email`}>
      <Mail size={18} aria-hidden="true" />
    </Link>}
  </div>
}
function CategoryInquiryCard({ category }: { category: BookCategory }) {
  const contact = buildCategoryInquiryUrls(category.label)
  return <article className="category-inquiry">
    <div className="category-inquiry-copy">
      <div className="eyebrow">BEYOND THESE PICKS</div>
      <h3>More {category.label.toLowerCase()}?</h3>
      <p>These are just a few favourites. Tell us what you’re looking for and we’ll check our shelves for you.</p>
      <small>We’ll confirm current availability and prices.</small>
    </div>
    <div className="category-inquiry-actions">
      {contact.whatsapp && <Link className="primary-button" href={contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Ask about ${category.label} on WhatsApp`}><MessageCircle size={15} aria-hidden="true" />WhatsApp</Link>}
      {contact.email && <Link className="catalogue-contact-button" href={contact.email} aria-label={`Email about ${category.label}`}><Mail size={15} aria-hidden="true" />Email</Link>}
      {!contact.whatsapp && !contact.email && <Link className="catalogue-contact-button" href="/about#shop-info">Contact the shop</Link>}
    </div>
  </article>
}

function CategoryPicker({ activeId, choose, close }: { activeId: string; choose: (id: string) => void; close: () => void }) {
  const [query, setQuery] = useState('')
  const search = query.trim().toLocaleLowerCase()
  const matches = categories.filter(category => category.label.toLocaleLowerCase().includes(search))
  return <Overlay title="Choose a category" close={close}>
    <div className="category-picker">
      <h2>Choose a category</h2>
      <label className="category-picker-search"><Search size={18} aria-hidden="true" />
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} data-dialog-initial-focus placeholder="Search categories" aria-label="Search categories" />
      </label>
      {matches.length ? <ul>{matches.map(category => <li key={category.id}>
        <button type="button" aria-pressed={activeId === category.id} onClick={event => {
          event.currentTarget.closest('dialog')?.close()
          choose(category.id)
        }}>
          {category.label}{activeId === category.id && <Check size={16} aria-hidden="true" />}
        </button>
      </li>)}</ul> : <p role="status">No categories match that search.</p>}
    </div>
  </Overlay>
}
function BrowseBooks({ onPreview }: BookActions) {
  const reduced = useReducedMotion()
  const [activeId, setActiveId] = useState(categories[0].id)
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
  const headingRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLElement>(null)
  const navigationTarget = useRef<string | null>(null)
  const sections = useRef(new Map<string, HTMLElement>())
  const category = categories.find(item => item.id === activeId) ?? categories[0]
  const index = categories.indexOf(category)
  useEffect(() => {
    const syncHash = () => {
      const id = window.location.hash.replace('#category-', '')
      const section = sections.current.get(id)
      if (!section) return
      navigationTarget.current = id
      setActiveId(id)
    }
    syncHash()
    window.addEventListener('hashchange', syncHash)
    window.addEventListener('popstate', syncHash)
    return () => { window.removeEventListener('hashchange', syncHash); window.removeEventListener('popstate', syncHash) }
  }, [])
  useEffect(() => {
    let frame = 0
    let settleTimer = 0
    const trackCategory = () => {
      frame = 0
      if (!headingRef.current) return
      // Allow for fractional pixels when scrollIntoView rounds the scroll offset.
      const boundary = headingRef.current.getBoundingClientRect().bottom + 28
      if (navigationTarget.current) {
        const destination = sections.current.get(navigationTarget.current)?.getBoundingClientRect()
        if (destination && Math.abs(destination.top - (boundary - 4)) > 6) return
        navigationTarget.current = null
      }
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
    const settleNavigation = () => { navigationTarget.current = null; if (!frame) frame = window.requestAnimationFrame(trackCategory) }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(trackCategory)
      if (navigationTarget.current) {
        window.clearTimeout(settleTimer)
        settleTimer = window.setTimeout(settleNavigation, 180)
      }
    }
    const interruptNavigation = () => { window.clearTimeout(settleTimer); navigationTarget.current = null }
    const onKeyDown = (event: KeyboardEvent) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) interruptNavigation() }
    const onScrollEnd = (event: Event) => { if (event.target === document || event.target === window) { window.clearTimeout(settleTimer); settleNavigation() } }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('wheel', interruptNavigation, { passive: true })
    window.addEventListener('touchstart', interruptNavigation, { passive: true })
    window.addEventListener('pointerdown', interruptNavigation, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scrollend', onScrollEnd)
    return () => {
      window.cancelAnimationFrame(frame); window.clearTimeout(settleTimer)
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll)
      window.removeEventListener('wheel', interruptNavigation); window.removeEventListener('touchstart', interruptNavigation)
      window.removeEventListener('pointerdown', interruptNavigation); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('scrollend', onScrollEnd)
    }
  }, [])
  useEffect(() => {
    const menu = menuRef.current
    const link = menu?.querySelector<HTMLElement>('[aria-current]')
    if (!menu || !link) return
    const bounds = menu.getBoundingClientRect(), active = link.getBoundingClientRect()
    if (active.top < bounds.top || active.bottom > bounds.bottom) menu.scrollTo({ top: menu.scrollTop + active.top - bounds.top - menu.clientHeight / 2 + active.height / 2, behavior: 'instant' })
  }, [activeId])
  const choose = (id: string) => {
    navigationTarget.current = id
    setActiveId(id)
    const hash = `#category-${id}`
    if (window.location.hash === hash) {
      sections.current.get(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
    } else {
      // Native fragment navigation keeps history and scrolling in one place.
      window.location.hash = hash
    }
  }
  return <div className="browse-page">
    <header className="browse-heading"><div><div className="eyebrow">{pages.collection.label}</div><h1>A little curiosity.<br /><em>A good beginning.</em></h1></div><div className="browse-heading-note"><BookOpen size={24} strokeWidth={1.2} /><p>Twenty corners of the bookshop. A few favourites in each. Keep scrolling, follow a curiosity, or ask us for a recommendation.</p><span className="browse-scroll-cue">SCROLL TO EXPLORE<ArrowRight size={14} /></span></div></header>
    <div className="browse-layout">
      <aside className="browse-sidebar">
        <div className="browse-menu-heading"><span className="eyebrow">THE CATEGORIES</span><span>{categories.length}</span></div>
        <nav ref={menuRef} className="category-menu" aria-label="Book categories">
          {categories.map((item, i) => <a href={`#category-${item.id}`} key={item.id} aria-current={activeId === item.id ? 'true' : undefined} onClick={event => { event.preventDefault(); choose(item.id) }}>
            <span>{String(i + 1).padStart(2, '0')}</span><span>{item.label}</span><ArrowRight size={15} aria-hidden="true" />
          </a>)}
        </nav>
      </aside>
      <div className="browse-stream">
        <div className="browse-pinned-heading category-section-heading" ref={headingRef}>
          <div>
            <div className="eyebrow">{String(index + 1).padStart(2, '0')} / {categories.length} CATEGORIES</div>
            <h2 id="active-category-title" aria-live="polite"><TypewriterTitle text={category.label} /></h2>
            <p>{category.description}</p>
          </div>
          <span className="browse-selection-note">Follow your<br />curiosity.</span>
          <button type="button" className="mobile-category-menu" aria-label={`Choose a category, current category ${category.label}`}
            aria-haspopup="dialog" aria-expanded={categoryPickerOpen} onClick={() => setCategoryPickerOpen(true)}>
            <span>Choose a category</span><ChevronDown size={21} aria-hidden="true" />
          </button>
        </div>
        {categories.map((item, i) => <section className="browse-category" id={`category-${item.id}`} aria-labelledby={`category-label-${item.id}`} key={item.id}
          ref={element => { if (element) sections.current.set(item.id, element); else sections.current.delete(item.id) }}>
          <h3 className="category-section-marker" id={`category-label-${item.id}`}><span>{String(i + 1).padStart(2, '0')}</span>{item.label}<span>THE PICKS</span></h3>
          <div className="browse-selection"><BookGrid items={item.books} onPreview={onPreview} catalogueCard /><CategoryInquiryCard category={item} /></div>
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
      {catalogueBook && <div className="eyebrow">{catalogueBook.genre} · {catalogueBook.year} · {catalogueBook.languageLabel}</div>}
      <h2 lang={catalogueBook?.primaryLanguage.id} dir={catalogueBook?.primaryLanguage.direction}>{book.title}</h2>
      <p className="detail-author">{format(ui.common.byAuthor, { author: book.author })}</p>
      {catalogueBook && <><p>{catalogueBook.description}</p><blockquote>“{catalogueBook.note}”</blockquote></>}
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
