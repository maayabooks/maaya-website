import { Bookmark } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { pages } from '../content'

const stops = [
  { id: 'best-sellers', label: 'Bestsellers' },
  { id: 'shop-journal', label: pages.journal.title },
  { id: 'shop-info', label: 'Visit' },
]

export function ShopContents() {
  const rail = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState(stops[0].id)
  const [pinned, setPinned] = useState(false)
  useEffect(() => {
    const sections = stops.flatMap(({ id }) => document.getElementById(id) ?? [])
    const contents = rail.current
    const hero = document.getElementById('bookshop-scenes')
    if (!contents || !hero || !sections.length) return
    const shell = contents.closest<HTMLElement>('#root')
    const bestsellers = sections[0]
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let navProgress = 0
    let frame = 0
    const update = () => {
      frame = 0
      const headerHeight = Number.parseFloat(getComputedStyle(contents).top) || 0
      const navHeight = headerHeight + contents.offsetHeight
      const distanceToShelf = bestsellers.getBoundingClientRect().top - navHeight
      const nextProgress = reducedMotion.matches || headerHeight === 0
        ? Number(distanceToShelf <= 1)
        : Math.max(0, Math.min(1, 1 - (distanceToShelf - 1) / headerHeight))
      if (nextProgress !== navProgress) {
        if ((nextProgress > 0) !== (navProgress > 0)) setPinned(nextProgress > 0)
        navProgress = nextProgress
        shell?.style.setProperty('--pinned-nav-progress', String(navProgress))
      }
      const readingLine = navHeight + Math.min(72, innerHeight * .08)
      const bounds = sections.map(section => section.getBoundingClientRect())
      const maxScroll = document.documentElement.scrollHeight - innerHeight
      const reachedEnd = maxScroll > 0 && window.scrollY >= maxScroll - 2
      const selected = reachedEnd ? sections.length - 1 : bounds.reduce((index, rect, i) => rect.top <= readingLine ? i : index, 0)
      setCurrent(sections[selected].id)
      const first = bounds[0].top
      const last = Math.min(bounds[bounds.length - 1].bottom, maxScroll - window.scrollY + readingLine)
      const progress = Math.max(0, Math.min(1, (readingLine - first) / Math.max(1, last - first)))
      contents.style.setProperty('--read-progress', String(progress))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    resize?.observe(hero)
    resize?.observe(bestsellers)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reducedMotion.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      resize?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reducedMotion.removeEventListener('change', schedule)
      shell?.style.removeProperty('--pinned-nav-progress')
    }
  }, [])

  return <nav className="shop-contents" ref={rail} data-pinned={pinned} inert={!pinned} aria-hidden={!pinned} aria-label="On this page">
    <a className="contents-cover" href="#bookshop-scenes" aria-label="Back to the opening scenes"><Bookmark size={17} strokeWidth={1.5} aria-hidden="true" /><span>Back to the cover</span></a>
    {stops.map(stop => <a key={stop.id} href={'#' + stop.id} aria-current={current === stop.id ? 'location' : undefined}>{stop.label}</a>)}
  </nav>
}
