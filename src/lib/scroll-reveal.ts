const targets = [
  ':scope > :not(.home-section, .bookshop-trust, .shop-highlights, .scene-hero, .shop-contents, .browse-page, .journal-index, .page-heading, .article-page, .full-book, .related, .our-story)',
  '[data-scroll-reveal]',
  '.browse-heading > *, .category-section-marker, .category-inquiry, .book-card, .full-book > *, .related > h2',
  '.article-byline, .journal-article-photo, .article-body > p, .page-heading > *',
  '.home-page .journal-editorial, .journal-teaser, .journal-more > h2, .journal-card',
  '.values-grid > div, .shop-info .shop-intro > :first-child',
  '.shop-info :is(.shop-detail-block, .shop-map, .shop-map-art, .shop-courier)',
].join(', ')

/** Reveal once per mounted page, including cards added by filtering or offers. */
export function observeScrollReveals(root: HTMLElement, options: { targets?: string; keepVisible?: boolean; staggerMs?: number } = {}) {
  if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const tracked = new Set<HTMLElement>()
  const reveal = (element: HTMLElement) => {
    if (element.dataset.reveal !== 'pending') return
    element.dataset.reveal = 'visible'
    observer.unobserve(element)
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) reveal(entry.target as HTMLElement)
  }, { threshold: 0, rootMargin: '0px 0px -24px 0px' })
  const scan = () => {
    for (const element of tracked) if (!root.contains(element)) {
      observer.unobserve(element)
      tracked.delete(element)
    }
    const additions = Array.from(root.querySelectorAll<HTMLElement>(options.targets ?? targets))
      .filter(element => !tracked.has(element))
      .map(element => {
        const bounds = options.keepVisible ? element.getBoundingClientRect() : null
        return { element, alreadyVisible: bounds && bounds.top < window.innerHeight && bounds.bottom > 0 }
      })

    // Read all geometry before writing reveal attributes, especially on the collection.
    additions.forEach(({ element, alreadyVisible }) => {
      tracked.add(element)
      if (alreadyVisible) {
        element.dataset.reveal = 'settled'
        return
      }
      const index = element.parentElement ? [...element.parentElement.children].indexOf(element) : 0
      element.style.setProperty('--reveal-delay', `${Math.min(index, 5) * (options.staggerMs ?? 55)}ms`)
      element.dataset.reveal = 'pending'
      observer.observe(element)
    })
  }
  const onFocus = (event: FocusEvent) => {
    if (!(event.target instanceof Element)) return
    for (const element of tracked) if (element.contains(event.target)) {
      element.dataset.reveal = 'settled'
      observer.unobserve(element)
    }
  }
  const onAnimationEnd = (event: AnimationEvent) => {
    if (event.animationName !== 'content-reveal' || !(event.target instanceof HTMLElement)) return
    if (tracked.has(event.target)) event.target.dataset.reveal = 'settled'
  }
  scan()
  const mutations = new MutationObserver(scan)
  mutations.observe(root, { childList: true, subtree: true })
  root.addEventListener('focusin', onFocus)
  root.addEventListener('animationend', onAnimationEnd)
  return () => {
    observer.disconnect()
    mutations.disconnect()
    root.removeEventListener('focusin', onFocus)
    root.removeEventListener('animationend', onAnimationEnd)
    for (const element of tracked) {
      delete element.dataset.reveal
      element.style.removeProperty('--reveal-delay')
    }
  }
}
