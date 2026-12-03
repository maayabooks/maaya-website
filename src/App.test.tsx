// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import RealApp from './App'
import { StationeryShopDetails } from './components/Stationery'
import { useSyncExternalStore } from 'react'

// Use the default carousel so arrival tests are independent of Studio edits.
vi.mock('../.cache/content/home.json', async importOriginal => {
  const actual = await importOriginal<{ default: Record<string, unknown> }>()
  return { default: { ...actual.default, scenes: undefined } }
})
// Keep scroll positions deterministic when the local Studio catalogue is reordered.
vi.mock('../.cache/content/catalog.json', async importOriginal => {
  const { default: catalog } = await importOriginal<{ default: { genres: { id: string; label: string }[]; bookPrices?: Record<string, unknown> } }>()
  const order = ['fiction', 'poetry-essays', 'art-culture', 'nature', 'philosophy', 'memoir', 'history', 'geography', 'science']
  const position = (id: string) => order.includes(id) ? order.indexOf(id) : order.length
  return { default: {
    ...catalog,
    genres: [...catalog.genres].sort((a, b) => position(a.id) - position(b.id)),
    bookPrices: { ...catalog.bookPrices, calculus: { amountPaise: 79900 } },
  } }
})
vi.mock('next/router', () => {
  const router = {
    push: async (path: string) => { window.location.hash = path.startsWith('/collection#') ? path.slice(path.indexOf('#')) : path; fireEvent(window, new HashChangeEvent('hashchange')); return true },
    replace: async () => true,
  }
  return { default: router, useRouter: () => router }
})
const subscribe = (callback: () => void) => { window.addEventListener('hashchange', callback); return () => window.removeEventListener('hashchange', callback) }
function App() {
  const route = useSyncExternalStore(subscribe, () => window.location.hash.slice(1) || '/', () => '/')
  return <RealApp route={route} />
}
import { format, inquiry, stationery, ui } from './content'
import { categories } from './categories'
import { books, languages } from './books'
import { offers } from './lib/offers'
import * as bookPrices from './components/BookPrice'
import shopDetails from '../.cache/content/shop.json'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  delete document.documentElement.dataset.storefrontPalette
  delete document.documentElement.dataset.stationeryTheme
  window.location.hash = '/'
  Object.defineProperty(window, 'matchMedia', { writable: true, value: vi.fn().mockImplementation((query: string) => ({ matches: query.includes('reduced-motion'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })) })
  window.scrollTo = vi.fn()
  HTMLElement.prototype.scrollIntoView = vi.fn()
  HTMLElement.prototype.scrollTo = vi.fn()
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
})
afterEach(cleanup)

async function openRoute(path: string) {
  window.location.hash = path
  fireEvent(window, new HashChangeEvent('hashchange'))
  await waitFor(() => expect(document.querySelector('#page-content[inert]')).toBeNull())
}
describe('bookshop journeys', () => {
  it.each(['/', '/stationery'])('lets visitors stop scrolling information and keep it stopped on %s', route => {
    render(<RealApp route={route} />)
    const stop = screen.getByRole('button', { name: 'Stop scrolling shopping information' })
    const strip = stop.closest('[data-stopped]')
    expect(strip?.getAttribute('data-stopped')).toBe('false')
    fireEvent.click(stop)
    fireEvent.blur(stop)
    expect(strip?.getAttribute('data-stopped')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Start scrolling shopping information' }))
    expect(strip?.getAttribute('data-stopped')).toBe('false')
  })

  it('leaves the skip link first on entry and moves focus into the page when activated', () => {
    render(<RealApp route="/" />)
    expect(document.activeElement).toBe(document.body)
    fireEvent.click(screen.getByRole('link', { name: ui.accessibility.skipContent }))
    expect(document.activeElement?.id).toBe('page-content')
  })

  it('keeps the stationery theme preference separate from the bookstore', async () => {
    localStorage.setItem('dog-ear-theme', JSON.stringify('light'))
    const view = render(<RealApp route="/stationery" />)
    fireEvent.click(screen.getByRole('button', { name: 'Switch stationery to dark mode' }))
    await waitFor(() => expect(document.documentElement.dataset.stationeryTheme).toBe('dark'))
    expect(localStorage.getItem('dog-ear-theme')).toBe('"light"')
    view.unmount()
    render(<RealApp route="/stationery" />)
    expect(await screen.findByRole('button', { name: 'Switch stationery to light mode' })).toBeTruthy()
  })

  it('keeps the active hero accent when moving through bookstore pages', async () => {
    const view = render(<RealApp route="/" />)
    const scenes = within(screen.getByRole('region', { name: 'Bookshop scenes' }))
    fireEvent.click(within(scenes.getByRole('group', { name: 'Featured scenes' })).getByRole('button', { name: 'Nature' }))
    await waitFor(() => expect(document.documentElement.dataset.storefrontPalette).toBe('forest'))
    expect(sessionStorage.getItem('margin-storefront-palette')).toBe('forest')

    view.rerender(<RealApp route="/collection" />)
    await waitFor(() => expect(document.querySelector('.scene-hero')).toBeNull())
    view.rerender(<RealApp route="/journal" />)
    view.rerender(<RealApp route="/about" />)
    expect(document.documentElement.dataset.storefrontPalette).toBe('forest')
  })
  it('connects configured stationery shop details to working contact and map links', () => {
    const data = { ...stationery.shop, address: 'Test Shop\nChennai', hours: 'Mon–Sat · 10 am–7 pm', phone: '+91 98765 43210', email: 'shop@example.com', whatsapp: '919876543210', directionsUrl: 'https://www.google.com/maps?q=Chennai', mapEmbedUrl: 'https://www.google.com/maps?q=Chennai&output=embed' }
    render(<StationeryShopDetails data={data} />)
    expect(screen.getByRole('link', { name: data.phone }).getAttribute('href')).toBe('tel:+919876543210')
    expect(screen.getByRole('link', { name: data.email }).getAttribute('href')).toBe('mailto:shop@example.com')
    expect(screen.getByRole('link', { name: data.whatsappLabel }).getAttribute('href')).toBe('https://wa.me/919876543210')
    expect(screen.getByRole('link', { name: data.directionsLabel }).getAttribute('href')).toBe(data.directionsUrl)
    expect(screen.getByTitle(data.mapTitle).getAttribute('src')).toBe(data.mapEmbedUrl)
    expect(screen.queryByText(data.contactPending)).toBeNull()
  })

  it('gives the stationery shop its own shell and mobile navigation', async () => {
    render(<RealApp route="/stationery" />)
    expect(screen.getAllByRole('banner')).toHaveLength(1)
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(stationery.hero.title)
    expect(screen.queryByRole('button', { name: 'Search books' })).toBeNull()
    expect(screen.queryByRole('link', { name: /My bookshelf/ })).toBeNull()
    expect(document.title).toBe(stationery.metadata.title)
    expect(screen.getByRole('heading', { name: stationery.shop.title })).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'What our customers say' })).getAllByText('Sample review')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Visit Margin Bookshop' }).getAttribute('href')).toBe('/')
    const showcase = screen.getByRole('region', { name: stationery.showcase.title })
    expect(within(showcase).getAllByRole('article')).toHaveLength(8)
    for (const item of stationery.showcase.items) expect(within(showcase).getByRole('heading', { name: item.name })).toBeTruthy()
    expect(screen.getByText(stationery.shop.addressPending)).toBeTruthy()
    expect(screen.getByText(stationery.shop.hoursPending)).toBeTruthy()
    expect(screen.getByText(stationery.shop.contactPending)).toBeTruthy()
    expect(within(screen.getByRole('list', { name: stationery.value.comparison.usualLabel })).getAllByRole('listitem')).toHaveLength(5)
    expect(within(screen.getByRole('list', { name: stationery.value.comparison.directLabel })).getAllByRole('listitem')).toHaveLength(4)
    const comparison = screen.getByRole('figure', { name: stationery.value.comparison.title })
    expect(comparison.querySelectorAll('.chain-pictogram')).toHaveLength(9)
    expect(within(comparison).getAllByText('+ markup')).toHaveLength(2)
    fireEvent.click(within(comparison).getByRole('button', { name: 'How pricing works' }))
    const pricing = screen.getByRole('dialog', { name: 'How pricing works' })
    expect(within(pricing).getByText(stationery.value.comparison.note)).toBeTruthy()
    fireEvent.click(within(pricing).getByRole('button', { name: ui.accessibility.closeDialog }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'How pricing works' })).toBeNull())
    expect(document.querySelector('.stationery-header')?.hasAttribute('data-reveal')).toBe(false)
    expect(document.querySelector('main')?.hasAttribute('data-reveal')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Open stationery menu' }))
    const menu = screen.getByRole('navigation', { name: 'Stationery mobile navigation' })
    fireEvent.click(within(menu).getByRole('link', { name: stationery.nav.range }))
    expect(screen.queryByRole('navigation', { name: 'Stationery mobile navigation' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Open stationery menu' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('uses one category order and sends individual bestseller enquiries to WhatsApp', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('bookshop')
    const scenes = within(screen.getByRole('region', { name: 'Bookshop scenes' }))
    const shelf = within(screen.getByRole('region', { name: 'Bestsellers' }))
    const labels = ['Fiction', 'Travel', 'Nature', 'College guides', 'Exam books']
    expect(within(scenes.getByRole('group', { name: 'Featured scenes' })).getAllByRole('button').map(button => button.textContent)).toEqual(labels)
    expect(within(shelf.getByRole('group', { name: 'Bestseller categories' })).getAllByRole('button').map(button => button.textContent)).toEqual(labels)
    expect(within(shelf.getByRole('list', { name: 'Fiction' })).getAllByRole('listitem')).toHaveLength(6)
    expect(shelf.queryByRole('list', { name: 'Bookshop information' })).toBeNull()
    expect(shelf.queryByText(/These are the books readers keep asking for/)).toBeNull()
    fireEvent.click(shelf.getByRole('button', { name: 'Travel' }))
    const link = shelf.getByRole('link', { name: /Enquire about The Art of Travel on WhatsApp/ }) as HTMLAnchorElement
    const url = new URL(link.href)
    expect(url.pathname).toBe('/' + shopDetails.contact.whatsapp)
    expect(link.target).toBe('_blank')
    expect(url.searchParams.get('text')).toBe("Hi, I'd like to enquire about The Art of Travel by Alain de Botton.")
    const email = shelf.getByRole('link', { name: 'Enquire about The Art of Travel by email' }) as HTMLAnchorElement
    expect(email.protocol).toBe('mailto:')
    expect(screen.queryByRole('link', { name: 'Search the catalogue' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Exam books and study guides' })).toBeNull()
  })

  it('lets each academic hero CTA select and focus its corresponding shelf', async () => {
    render(<RealApp route="/" />)
    const scenes = within(screen.getByRole('region', { name: 'Bookshop scenes' }))
    const featured = within(scenes.getByRole('group', { name: 'Featured scenes' }))
    const shelf = within(screen.getByRole('region', { name: 'Bestsellers' }))
    expect(scenes.queryByRole('combobox')).toBeNull()
    for (const label of ['College guides', 'Exam books']) {
      fireEvent.click(featured.getByRole('button', { name: label }))
      const action = await scenes.findByRole('link', { name: 'Browse ' + label.toLowerCase() })
      await waitFor(() => expect(shelf.getByRole('button', { name: label }).getAttribute('aria-pressed')).toBe('true'))
      await act(async () => { fireEvent.click(action) })
      await waitFor(() => expect(shelf.getByRole('button', { name: label }).getAttribute('aria-pressed')).toBe('true'))
      expect(within(shelf.getByRole('list', { name: label })).getAllByRole('listitem')).toHaveLength(5)
      expect(shelf.getAllByRole('img')).toHaveLength(5)
      expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: expect.stringMatching(/^(instant|smooth)$/) })
    }
  })

  it('keeps shelf selections local and resyncs them on return to the hero', async () => {
    render(<RealApp route="/" />)
    const hero = within(screen.getByRole('region', { name: 'Bookshop scenes' }))
    const shelf = within(screen.getByRole('region', { name: 'Bestsellers' }))
    const setScroll = (position: number) => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: position })
      fireEvent.scroll(window)
    }
    try {
      fireEvent.click(hero.getByRole('button', { name: 'Travel' }))
      await waitFor(() => expect(shelf.getByRole('button', { name: 'Travel' }).getAttribute('aria-pressed')).toBe('true'))
      setScroll(700)
      fireEvent.click(shelf.getByRole('button', { name: 'Nature' }))
      expect(hero.getByRole('button', { name: 'Travel' }).getAttribute('aria-pressed')).toBe('true')
      expect(shelf.getByRole('button', { name: 'Nature' }).getAttribute('aria-pressed')).toBe('true')
      setScroll(0)
      expect(shelf.getByRole('button', { name: 'Travel' }).getAttribute('aria-pressed')).toBe('true')
    } finally { setScroll(0) }
  })

  it('opens catalogue and publisher shelf books with matching enquiry links', async () => {
    render(<RealApp route="/" />)
    const shelf = within(screen.getByRole('region', { name: 'Bestsellers' }))
    for (const [category, title] of [['Fiction', 'Before the Coffee Gets Cold'], ['College guides', 'Calculus Volume 1']]) {
      fireEvent.click(shelf.getByRole('button', { name: category }))
      const direct = shelf.getByRole('link', { name: 'Enquire about ' + title + ' on WhatsApp' })
      const expectedPrice = category === 'College guides' ? '₹799' : null
      const cardPrice = direct.closest('li')?.querySelector('.book-price strong')
      expect(cardPrice?.textContent ?? null).toBe(expectedPrice)
      fireEvent.click(shelf.getByRole('button', { name: format(ui.accessibility.previewBook, { title }) }))
      const dialog = await screen.findByRole('dialog', { name: title })
      expect(dialog.querySelector('.book-price strong')?.textContent ?? null).toBe(expectedPrice)
      expect(within(dialog).getByRole('button', { name: 'Add to cart: ' + title }).getAttribute('aria-describedby')).toBe('book-preview-stock-note')
      expect(within(dialog).getByText('Availability and pricing depend on current stock.')).toBeTruthy()
      expect(within(dialog).getByRole('link', { name: 'Ask about this book' }).getAttribute('href')).toBe(direct.getAttribute('href'))
      expect(within(dialog).getByRole('link', { name: 'Enquire by email' }).getAttribute('href')).toMatch(/^mailto:/)
      fireEvent.click(within(dialog).getByRole('button', { name: ui.accessibility.closeDialog }))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    }
  })

  it('runs on arrival and holds the departing scene and its elapsed time while browsing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }))
    const scroll = (position: number) => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: position })
      fireEvent.scroll(window)
    }
    const tick = (duration: number) => act(async () => vi.advanceTimersByTimeAsync(duration))
    try {
      scroll(0)
      render(<App />)
      const hero = screen.getByRole('region', { name: 'Bookshop scenes' })
      const scenes = within(hero)
      const countdown = hero.querySelector<HTMLElement>('.scene-progress-fill')!
      expect(countdown.style.getPropertyValue('--scene-rotation-delay')).toBe('11000ms')
      expect(countdown.dataset.running).toBe('true')
      await tick(4000)
      const hover = new MouseEvent('pointermove', { bubbles: true })
      Object.defineProperty(hover, 'pointerType', { value: 'mouse' })
      fireEvent(hero, hover)
      fireEvent.pointerOut(hero)
      const next = scenes.getByRole('button', { name: 'Next scene' })
      fireEvent.focusIn(next)
      await tick(11000)
      expect(countdown.dataset.running).toBe('false')
      expect(scenes.getByRole('heading', { name: 'One more chapter.' })).toBeTruthy()
      fireEvent.focusOut(next, { relatedTarget: document.body })
      await tick(0)
      expect(countdown.dataset.running).toBe('true')
      scroll(400)
      await tick(12000)
      expect(scenes.getByRole('heading', { name: 'One more chapter.' })).toBeTruthy()
      expect(countdown.dataset.running).toBe('false')
      scroll(0)
      expect(countdown.dataset.running).toBe('true')
      await tick(7000)
      expect(scenes.getByRole('heading', { name: 'Take the long way.' })).toBeTruthy()
      visibility.mockReturnValue(true)
      fireEvent(document, new Event('visibilitychange'))
      await tick(20000)
      expect(scenes.getByRole('button', { name: 'Scene rotation paused' })).toBeTruthy()
      expect(scenes.getByRole('heading', { name: 'Take the long way.' })).toBeTruthy()
      visibility.mockReturnValue(false)
      fireEvent(document, new Event('visibilitychange'))
      const pause = scenes.getByRole('button', { name: 'Pause scene rotation' })
      fireEvent.click(pause)
      await tick(12000)
      expect(scenes.getByRole('heading', { name: 'Take the long way.' })).toBeTruthy()
      fireEvent.click(scenes.getByRole('button', { name: 'Play scene rotation' }))
      await tick(11000)
      expect(scenes.getByRole('heading', { name: 'Closer to the wild.' })).toBeTruthy()
    } finally { cleanup(); scroll(0); visibility.mockRestore(); vi.useRealTimers() }
  })

  it('keeps the first scene static when the visitor requests reduced motion', () => {
    vi.useFakeTimers()
    try {
      render(<App />)
      expect(screen.getByRole('heading', { name: 'One more chapter.' })).toBeTruthy()
      act(() => vi.advanceTimersByTime(24000))
      expect(screen.getByRole('heading', { name: 'One more chapter.' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Scene rotation paused' }).getAttribute('aria-disabled')).toBe('true')
    } finally { cleanup(); vi.useRealTimers() }
  })

  it('does not render retired reading list routes', () => {
    render(<RealApp route="/reading-lists/a-quieter-weekend" />)
    expect(document.querySelector('.empty-state h1')?.textContent).toBe('This page wandered off.')
    expect(document.querySelector('.list-card')).toBeNull()
  })

  it('switches category selections through a menu and prepares matching enquiries', () => {
    render(<RealApp route="/collection" />)
    const menu = screen.getByRole('navigation', { name: 'Book categories' })
    for (const category of categories) {
      fireEvent.click(within(menu).getByRole('link', { name: new RegExp(category.label) }))
      const section = document.getElementById(`category-${category.id}`)!
      expect(section.querySelectorAll('.book-card')).toHaveLength(category.books.length)
      if (category.id === 'fiction') {
        const firstBook = category.books[0]
        const card = section.querySelector<HTMLElement>('.book-card')!
        const actions = within(card.querySelector<HTMLElement>('.catalogue-book-actions')!)
        expect(actions.getByRole('button', { name: 'Add to cart: ' + firstBook.title })).toBeTruthy()
        expect(actions.getByRole('link', { name: `Enquire about ${firstBook.title} on WhatsApp` }).getAttribute('href')).toMatch(/^https:\/\/wa\.me\//)
        expect(actions.getByRole('link', { name: `Enquire about ${firstBook.title} by email` }).getAttribute('href')).toMatch(/^mailto:/)
        expect(card.querySelector('.book-meta, .book-language')).toBeNull()
      }
      if (category.id === 'school-guides' || category.id === 'exam-prep') {
        expect(category.books).toHaveLength(5)
        expect(section.querySelectorAll('.publisher-catalogue-cover')).toHaveLength(5)
      } else {
        expect(category.books.length).toBeLessThanOrEqual(3)
      }
      expect(document.querySelectorAll('.browse-category')).toHaveLength(22)
      expect(window.location.hash).toBe(`#category-${category.id}`)
      const whatsapp = within(section).getByRole('link', { name: `Ask about ${category.label} on WhatsApp` }) as HTMLAnchorElement
      const draft = new URL(whatsapp.href)
      expect(draft.searchParams.get('text')).toContain(category.label)
      expect(draft.searchParams.get('text')).toContain('currently have available')
      const email = within(section).getByRole('link', { name: `Email about ${category.label}` }) as HTMLAnchorElement
      expect(new URL(email.href).searchParams.get('body')).toBe(draft.searchParams.get('text'))
    }
  })

  it('selects a category from its deep link and follows hash navigation', () => {
    window.location.hash = '#category-nature'
    render(<RealApp route="/collection" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Nature' })).toBeTruthy()
    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled()
    expect(document.getElementById('category-fiction')).not.toBeNull()
    window.location.hash = '#category-memoir'
    fireEvent(window, new HashChangeEvent('hashchange'))
    expect(screen.getByRole('heading', { level: 2, name: 'Memoir' })).toBeTruthy()
  })

  it('uses native category navigation and scrolls explicitly only when reselecting the current anchor', () => {
    render(<RealApp route="/collection" />)
    vi.mocked(HTMLElement.prototype.scrollIntoView).mockClear()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Book categories' })).getByRole('link', { name: /Nature/ }))
    expect(window.location.hash).toBe('#category-nature')
    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Book categories' })).getByRole('link', { name: /Nature/ }))
    fireEvent(window, new HashChangeEvent('hashchange'))
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('tracks the visible section while keeping all categories in the scroll stream', async () => {
    render(<RealApp route="/collection" />)
    let offset = 0
    const rect = (top: number, height: number) => ({ top, bottom: top + height, height, width: 600, left: 0, right: 600, x: 0, y: top, toJSON: () => ({}) })
    document.querySelector<HTMLElement>('.browse-pinned-heading')!.getBoundingClientRect = () => rect(0, 180)
    for (const [index, category] of categories.entries()) {
      document.getElementById(`category-${category.id}`)!.getBoundingClientRect = () => rect(index * 1000 + 200 - offset, 1000)
    }
    offset = 3000
    fireEvent.scroll(window)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Nature'))
    expect(screen.getByRole('button', { name: 'Choose a category, current category Nature' })).toBeTruthy()
    offset = 8000
    fireEvent.scroll(window)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Science'))
    expect(document.querySelectorAll('.browse-category')).toHaveLength(22)
    expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('shows the trust strip and closes with shop contacts, reviews, and a stationery teaser', () => {
    render(<App />)
    const page = document.getElementById('page-content')!
    const sections = [...page.children].map(element => element.className)
    const destinations = ['best-sellers', 'shop-journal', 'shop-info']
    expect([...page.querySelectorAll('.home-section')].map(section => section.id)).toEqual(destinations)
    const contents = page.querySelector('.shop-contents')!
    expect([...contents.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(['#bookshop-scenes', ...destinations.map(id => '#' + id)])
    expect(sections).not.toContain('home-lists')
    const trustStrip = screen.getByRole('list', { name: 'About shopping at Margin' })
    expect(trustStrip.closest('.bookshop-trust')?.previousElementSibling?.id).toBe('bookshop-scenes')
    expect(within(trustStrip).getAllByRole('listitem')).toHaveLength(3)
    const reviews = screen.getByRole('region', { name: 'What readers say' })
    expect(reviews.parentElement?.previousElementSibling?.id).toBe('shop-info')
    expect(within(reviews).getAllByText('Sample review')).toHaveLength(2)
    expect(within(reviews).getByRole('img', { name: '5 out of 5 stars' })).toBeTruthy()
    expect(reviews.querySelector('figure[aria-hidden="false"]')?.textContent).toContain('Bookshop visitor')
    fireEvent.click(within(reviews).getByRole('button', { name: 'Next review' }))
    expect(within(reviews).getByRole('img', { name: '4 out of 5 stars' })).toBeTruthy()
    expect(reviews.querySelector('figure[aria-hidden="false"]')?.textContent).toContain('Book enquiry')
    expect(screen.getByRole('link', { name: stationery.promo.link }).getAttribute('href')).toBe('/stationery')
    expect(document.querySelector('.closing, .manifesto')).toBeNull()
    expect(page.hasAttribute('inert')).toBe(false)
    const shop = within(document.querySelector<HTMLElement>('.shop-info')!)
    expect(shop.queryByRole('heading', { name: 'Courier delivery' })).toBeNull()
    expect(shop.queryByRole('heading', { name: 'Coupons and offers' })).toBeNull()
    expect(shop.queryByText(/demo shop details/i)).toBeNull()
    const directions = shop.getByRole('link', { name: /Open in Maps/ }) as HTMLAnchorElement
    expect(new URL(directions.href).searchParams.get('query')).toBe(shopDetails.visit.coordinates)
    expect(directions.className).toBe('shop-map-art')
    expect(directions.querySelector('.shop-map-button')?.textContent).toBe('Open in Maps')
    expect(shop.getByRole('link', { name: shopDetails.contact.phone }).getAttribute('href')).toBe('tel:+910000000000')
    expect(shop.getByRole('link', { name: shopDetails.contact.email })).toBeTruthy()
    expect(shop.getByRole('link', { name: 'Instagram' }).textContent).toBe('')
    expect(document.querySelector('#shop-contact .shop-socials')).toBeTruthy()
    expect(shop.queryByText(shopDetails.contact.socialTitle)).toBeNull()
    expect(document.querySelector('.home-shop-heading h2')?.id).toBe('shop-info-title')
    expect(within(document.querySelector<HTMLElement>('.home-shop-heading')!).getByRole('link').getAttribute('href')).toBe('/about')
    expect(document.querySelectorAll('.home-visit-copy .shop-contact-links > a')).toHaveLength(2)
    const directory = document.querySelector('.home-shop-location')!
    expect(directory.children).toHaveLength(3)
    expect(directory.children[1].nextElementSibling?.id).toBe('shop-contact')
    expect(shop.getByRole('heading', { name: 'Address' })).toBeTruthy()
    expect(shop.getByRole('heading', { name: 'Contact' })).toBeTruthy()
    expect(document.querySelectorAll('.home-shop-detail-heading > svg + h3')).toHaveLength(3)
    expect(document.querySelectorAll('#shop-contact .shop-contact-text-link > span + svg')).toHaveLength(2)
    expect(directory.querySelector('.shop-hours strong')?.textContent).toBe('Monday–Saturday')
    expect(directory.querySelector('.shop-hours span')?.textContent).toBe('10 am–8 pm')
    expect(document.querySelector('.home-visit-copy')?.nextElementSibling?.className).toBe('shop-map-art')
    expect(shop.queryByRole('link', { name: 'Ask about delivery' })).toBeNull()
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByText(/12 Example Lane/)).toBeTruthy()
    expect(footer.getByText(shopDetails.visit.hours[0])).toBeTruthy()
    expect(shop.getByText('Chennai area map')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'The Margin newsletter' })).toBeNull()
  })
  it('keeps the clicked title during a long jump and lets manual scrolling take over', async () => {
    render(<RealApp route="/collection" />)
    let offset = 0
    const rect = (top: number) => ({ top, bottom: top + 1000, height: 1000, width: 600, left: 0, right: 600, x: 0, y: top, toJSON: () => ({}) })
    document.querySelector<HTMLElement>('.browse-pinned-heading')!.getBoundingClientRect = () => ({ ...rect(0), bottom: 180, height: 180 })
    categories.forEach((category, index) => { document.getElementById(`category-${category.id}`)!.getBoundingClientRect = () => rect(index * 1000 + 200 - offset) })
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Book categories' })).getByRole('link', { name: /Science/ }))
    offset = 7000
    await act(async () => {
      fireEvent.scroll(window)
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Science')
    fireEvent.wheel(window, { deltaY: 100 })
    fireEvent.scroll(window)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Geography'))
  })
  it('keeps the header mounted and defers offscreen categories when opening Our Collection', async () => {
    const view = render(<RealApp route="/" />)
    const outgoingPage = document.getElementById('page-content')!
    const header = document.querySelector('.header')
    expect(outgoingPage.classList.contains('home-page')).toBe(true)
    view.rerender(<RealApp route="/collection" />)
    expect(document.querySelector('.header')).toBe(header)
    expect(outgoingPage.isConnected).toBe(false)
    expect(document.querySelector('.browse-heading')).toBeTruthy()
    expect(document.querySelector('.header')).toBe(header)
    expect(screen.getByRole('link', { name: 'Our Collection', current: 'page' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Before the Coffee Gets Cold' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Braiding Sweetgrass' })).toBeNull()
    const nature = within(screen.getByRole('region', { name: /Nature/ }))
    expect(await nature.findByRole('link', { name: 'Braiding Sweetgrass' }, { timeout: 3000 })).toBeTruthy()
  })
  it('defaults to dark mode and persists the chosen theme across remounts', async () => {
    const view = render(<App />)
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
    expect(JSON.parse(localStorage.getItem('dog-ear-theme')!)).toBe('light')
    view.unmount(); render(<App />)
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeTruthy()
  })
  it('changes category through the mobile picker and updates the desktop choice', async () => {
    render(<RealApp route="/collection" />)
    fireEvent.click(screen.getByRole('button', { name: /Choose a category, current category/ }))
    const picker = within(screen.getByRole('dialog', { name: 'Choose a category' }))
    expect(picker.queryByRole('searchbox')).toBeNull()
    expect(picker.getByRole('button', { name: 'Fiction' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(picker.getByRole('button', { name: 'Nature' }))
    await screen.findByRole('heading', { level: 2, name: 'Nature' })
    const menu = screen.getByRole('navigation', { name: 'Book categories' })
    expect(within(menu).getByRole('link', { name: /Nature/ }).getAttribute('aria-current')).toBe('true')
    expect(screen.getByRole('link', { name: 'Braiding Sweetgrass' })).toBeTruthy()
  })

  it('keeps the cart in a drawer and restores saved titles from the same device', async () => {
    localStorage.setItem('dog-ear-shelf', '[1,2]')
    const view = render(<RealApp route="/" />)
    for (const route of ['/', '/collection', '/journal', '/about', '/book/2']) {
      view.rerender(<RealApp route={route} />)
      await waitFor(() => expect(document.querySelector('#page-content[inert]')).toBeNull())
      expect(document.querySelector('#page-content')?.hasAttribute('data-sticky-header')).toBe(['/collection', '/journal', '/about'].includes(route))
      expect(screen.queryByRole('link', { name: 'Search the catalogue' })).toBeNull()
      const homeLink = within(screen.getByRole('navigation', { name: ui.accessibility.mainNavigation })).getByRole('link', { name: 'Home' })
      expect(homeLink.getAttribute('href')).toBe('/')
      expect(homeLink.getAttribute('aria-current')).toBe(route === '/' ? 'page' : null)
      expect(screen.getByRole('link', { name: 'Margin home' }).getAttribute('href')).toBe('/')
      expect(screen.getByRole('button', { name: 'Cart, 2 books' })).toBeTruthy()
      expect(document.querySelector('input[type="search"]')).toBeNull()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Cart, 2 books' }))
    const shelf = await screen.findByRole('dialog', { name: 'Cart' })
    expect(shelf.classList.contains('bookshelf-drawer')).toBe(true)
    expect(within(shelf).getByRole('button', { name: format(ui.accessibility.previewBook, { title: 'The Creative Act' }) })).toBeTruthy()
    expect(within(shelf).getByRole('link', { name: inquiry.ui.button })).toBeTruthy()
    expect(within(shelf).getByRole('link', { name: inquiry.ui.emailButton })).toBeTruthy()
    expect(within(shelf).getByText(/courier delivery across Tamil Nadu/)).toBeTruthy()
    fireEvent.click(within(shelf).getByRole('button', { name: 'Remove from cart: The Creative Act' }))
    expect(localStorage.getItem('dog-ear-shelf')).toBe('[2]')
    fireEvent.click(within(shelf).getByRole('button', { name: 'Close dialog' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('hides the entire row of prices if one book is unpriced and keeps prices in previews', async () => {
    const hasBookPrice = bookPrices.hasBookPrice
    const priceLookup = vi.spyOn(bookPrices, 'hasBookPrice').mockImplementation(id => id !== 'economics' && hasBookPrice(id))
    try {
      render(<RealApp route="/" />)
      const shelf = within(screen.getByRole('region', { name: 'Bestsellers' }))
      fireEvent.click(shelf.getByRole('button', { name: 'College guides' }))
      expect(shelf.getByRole('list', { name: 'College guides' }).getAttribute('data-show-prices')).toBe('false')
      expect(shelf.queryByText('₹799')).toBeNull()
      fireEvent.click(shelf.getByRole('button', { name: format(ui.accessibility.previewBook, { title: 'Calculus Volume 1' }) }))
      expect(within(await screen.findByRole('dialog', { name: 'Calculus Volume 1' })).getByText('₹799')).toBeTruthy()
    } finally { priceLookup.mockRestore() }
  })

  it('places Add to cart before the contact icons and adds a title once', () => {
    render(<RealApp route="/" />)
    const whatsapp = screen.getByRole('link', { name: 'Enquire about Before the Coffee Gets Cold on WhatsApp' })
    const actions = within(whatsapp.closest('li')!)
    const email = actions.getByRole('link', { name: 'Enquire about Before the Coffee Gets Cold by email' })
    const add = actions.getByRole('button', { name: 'Add to cart: Before the Coffee Gets Cold' })
    expect(Array.from(add.nextElementSibling!.children)).toEqual([whatsapp, email])
    fireEvent.click(add)
    const added = actions.getByRole('button', { name: 'In cart: Before the Coffee Gets Cold' })
    expect(added.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(added)
    expect(screen.getByRole('button', { name: 'Cart, 1 book' })).toBeTruthy()
    expect(localStorage.getItem('dog-ear-shelf')).toBe('[2]')
  })

  it('keeps dialog mounted for its exit and restores focus after dismissing', async () => {
    window.location.hash = '/collection'
    render(<App />)
    const trigger = screen.getByRole('button', { name: 'Preview Before the Coffee Gets Cold' })
    trigger.focus(); fireEvent.click(trigger)
    const dialog = await screen.findByRole('dialog')
    expect((dialog as HTMLDialogElement).open).toBe(true)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close dialog' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(trigger)
  })
  it('opens journal and about destinations', async () => {
    render(<App />)
    await openRoute('/journal/permission-to-read-slowly')
    await screen.findByRole('heading', { name: 'Permission to read slowly' })
    expect(screen.getByText(/Somewhere along the way/)).toBeTruthy()
    await openRoute('/about')
    await screen.findByRole('heading', { name: 'For the love of the page.' })
    expect(screen.getByAltText('An open book on a wooden bench shaded by ferns')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Open in Maps/ })).toBeTruthy()
    expect(screen.getByText('Can I buy books here?')).toBeTruthy()
    await openRoute('/not-a-page')
    await screen.findByRole('heading', { name: 'This page wandered off.' })
  })
  it('enquires directly about a book from its preview and detail page', async () => {
    const view = render(<RealApp route="/collection" />)
    fireEvent.click(screen.getByRole('button', { name: 'Preview Before the Coffee Gets Cold' }))
    const dialog = await screen.findByRole('dialog')
    const whatsapp = within(dialog).getByRole('link', { name: 'Ask about this book' }) as HTMLAnchorElement
    const draft = new URL(whatsapp.href)
    expect(draft.pathname).toBe(`/${inquiry.businessNumber}`)
    expect(draft.searchParams.get('text')).toContain('Before the Coffee Gets Cold')
    expect(draft.searchParams.get('text')).not.toContain('The Creative Act')
    expect(draft.searchParams.get('text')).toContain('other Fiction books')
    expect(draft.searchParams.get('text')).toContain('titles you currently have')
    const email = within(dialog).getByRole('link', { name: 'Enquire by email' }) as HTMLAnchorElement
    expect(new URL(email.href).searchParams.get('body')?.replaceAll('\r', '')).toBe(draft.searchParams.get('text'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close dialog' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    view.rerender(<RealApp route="/book/2" />)
    expect((await screen.findByRole('link', { name: 'Ask about this book' })).getAttribute('href')).toBe(whatsapp.getAttribute('href'))
    expect(screen.getByRole('link', { name: 'Back to our collection' }).getAttribute('href')).toBe('/collection#category-fiction')
  })

  it('retires the bookshelf page', () => {
    render(<RealApp route="/bookshelf" />)
    expect(screen.getByRole('heading', { level: 1, name: 'This page wandered off.' })).toBeTruthy()
    expect(document.querySelector('.availability-panel')).toBeNull()
  })

  it('preserves native-language book details without needing search', () => {
    const arabic = languages.find(language => language.id === 'ar')!
    const fixture = { ...books[0], id: 99, title: 'كتاب', genreId: 'fiction', genre: 'Fiction', languageIds: ['ar'], languageLabel: arabic.label, primaryLanguage: arabic }
    books.push(fixture)
    try {
      render(<RealApp route="/book/99" />)
      const title = screen.getByRole('heading', { level: 1, name: fixture.title })
      expect(title.getAttribute('lang')).toBe('ar')
      expect(title.getAttribute('dir')).toBe('rtl')
    } finally { cleanup(); books.pop() }
  })

  it('never shows coupons on the public homepage even for previously enabled content', () => {
    const originalEnabled = offers.enabled
    try {
      offers.enabled = true
      render(<App />)
      expect(screen.queryByRole('heading', { name: offers.title })).toBeNull()
      expect(screen.queryByText(offers.items[0].code)).toBeNull()
    } finally { offers.enabled = originalEnabled }
  })
  it('links each bestseller directly to a prefilled enquiry without a request section', () => {
    render(<App />)
    const link = screen.getByRole('link', { name: /Enquire about Before the Coffee Gets Cold on WhatsApp/ }) as HTMLAnchorElement
    expect(new URL(link.href).searchParams.get('text')).toBe("Hi, I'd like to enquire about Before the Coffee Gets Cold by Toshikazu Kawaguchi.")
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Request books' })).toBeNull()
  })

})
