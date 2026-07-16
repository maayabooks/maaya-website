import { ArrowDown, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react'
import { defaultSceneSettings, getHomeScenes, type SceneSettings } from '../home-scenes'
import type { HomeCategoryId } from '../home-categories'
import { site } from '../content'
import { SiteLink as Link } from './SiteLink'

const rotationDelay = 11000
const countdownStyle = { '--scene-rotation-delay': rotationDelay + 'ms' } as CSSProperties
const motionQuery = '(prefers-reduced-motion: reduce)'
const subscribeToMotion = (onChange: () => void) => {
  const query = window.matchMedia(motionQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const readMotionPreference = () => window.matchMedia(motionQuery).matches
const pauseForServerRender = () => true

export function HomeScenes({ settings = defaultSceneSettings, previewSceneId, onBrowse, onShelfSync }: {
  settings?: SceneSettings
  previewSceneId?: string
  onBrowse: (id: HomeCategoryId) => void
  onShelfSync: (id: HomeCategoryId) => void
}) {
  const { basePath = '' } = useRouter()
  const reduceMotion = useSyncExternalStore(subscribeToMotion, readMotionPreference, pauseForServerRender)
  const featured = getHomeScenes(settings)
  const panels = useRef<HTMLDivElement>(null)
  const selectionRequest = useRef(0)
  const clock = useRef({ sceneId: '', remaining: rotationDelay })
  const [selectedId, setSelectedId] = useState<HomeCategoryId>(featured[0].id)
  const [paused, setPaused] = useState(false)
  const [away, setAway] = useState(false)
  const [visible, setVisible] = useState(true)
  const [announcement, setAnnouncement] = useState('')
  const previewing = previewSceneId !== undefined
  const active = featured.find(scene => scene.id === (previewSceneId ?? selectedId)) ?? featured[0]
  const activeIndex = featured.indexOf(active)
  const advanceTo = featured[(activeIndex + 1) % featured.length].id
  const canPlay = !previewing && !reduceMotion && !away && visible
  const countingDown = canPlay && !paused
  const lastSyncedScene = useRef<HomeCategoryId>(active.id)

  useEffect(() => {
    // Leaving the hero preserves a shelf choice until the visitor returns.
    if (!away || lastSyncedScene.current !== active.id) onShelfSync(active.id)
    lastSyncedScene.current = active.id
  }, [active.id, away, onShelfSync])

  useEffect(() => {
    let awayFromTop = false
    const scroll = () => {
      const pastTop = window.scrollY > 2
      if (pastTop === awayFromTop) return
      awayFromTop = pastTop
      if (pastTop) selectionRequest.current++
      setAway(pastTop)
      if (!pastTop) setPaused(false)
    }
    const visibility = () => setVisible(!document.hidden)
    scroll()
    visibility()
    window.addEventListener('scroll', scroll, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('scroll', scroll)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  const prepareScene = useCallback(async (id: HomeCategoryId) => {
    const image = panels.current?.querySelector<HTMLImageElement>('[data-scene-id="' + id + '"] img')
    await image?.decode?.().catch(() => {})
  }, [])

  useEffect(() => {
    if (clock.current.sceneId !== active.id) clock.current = { sceneId: active.id, remaining: rotationDelay }
    if (!countingDown) return
    const countdown = clock.current
    const started = performance.now()
    let cancelled = false
    const timer = window.setTimeout(async () => {
      await prepareScene(advanceTo)
      if (cancelled || document.hidden || window.scrollY > 2) return
      const focused = document.activeElement
      const action = focused?.closest('.scene-primary') ? '.scene-primary' : focused?.closest('.scene-secondary') ? '.scene-secondary' : null
      setSelectedId(advanceTo)
      if (action) requestAnimationFrame(() => panels.current?.querySelector<HTMLElement>('.scene-panel:not([inert]) ' + action)?.focus({ preventScroll: true }))
    }, countdown.remaining)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      countdown.remaining = Math.max(0, countdown.remaining - (performance.now() - started))
    }
  }, [active.id, advanceTo, countingDown, prepareScene])

  const chooseScene = async (id: HomeCategoryId) => {
    const request = ++selectionRequest.current
    await prepareScene(id)
    if (request !== selectionRequest.current) return
    setSelectedId(id)
    const scene = featured.find(item => item.id === id)
    if (scene) setAnnouncement(scene.label + '. ' + scene.title)
  }
  const step = (direction: -1 | 1) => {
    const next = featured[(activeIndex + direction + featured.length) % featured.length]
    void chooseScene(next.id)
  }
  const browse = (event: MouseEvent<HTMLAnchorElement>, id: HomeCategoryId) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (!reduceMotion) event.currentTarget.animate?.([
      { scale: '.9' },
      { scale: '1.1', offset: .5 },
      { scale: '1' },
    ], { duration: 220, easing: 'ease-out' })
    onBrowse(id)
  }

  return <section
    id="bookshop-scenes"
    className={'scene-hero scene-palette-' + active.palette}
    aria-label="Bookshop scenes"
    aria-roledescription="carousel"
  >
    <h1 className="visually-hidden">{site.brand.name} bookshop</h1>
    <div className="scene-panels" ref={panels}>
      {featured.map(scene => {
        const current = scene.id === active.id
        return <div className="scene-panel" key={scene.id} data-scene-id={scene.id} inert={!current} aria-hidden={!current} role="group" aria-roledescription="slide" aria-label={scene.label}>
          <div className="scene-artwork">
            <img src={basePath + '/' + scene.image} alt={scene.alt} width="1200" height="800" fetchPriority={scene.id === featured[0].id ? 'high' : 'low'} onError={event => { event.currentTarget.hidden = true }} />
          </div>
          <div className="scene-copy">
            <span className="scene-category">{scene.label}</span>
            <h2>{scene.title}</h2>
            <p>{scene.description}</p>
            <div className="scene-actions">
              <Link href="#best-sellers" className="scene-primary" onClick={event => browse(event, scene.id)}>{scene.action}<ArrowDown size={16} aria-hidden="true" /></Link>
              <Link href="/collection" className="scene-secondary">Browse all books</Link>
            </div>
          </div>
        </div>
      })}
    </div>
    <div className="scene-navigation">
      <div className="scene-progress" aria-hidden="true">
        <span key={active.id} className="scene-progress-fill" data-running={countingDown} style={countdownStyle} />
      </div>
      <div className="scene-featured" role="group" aria-label="Featured scenes">
        {featured.map(scene => <button type="button" key={scene.id} title={scene.label} aria-pressed={scene.id === active.id} onClick={() => void chooseScene(scene.id)}><span>{scene.label}</span></button>)}
      </div>
      <div className="scene-tools" role="group" aria-label="Scene controls">
        <button type="button" aria-label="Previous scene" onClick={() => step(-1)}><ChevronLeft size={19} aria-hidden="true" /></button>
        <button type="button" aria-label="Next scene" onClick={() => step(1)}><ChevronRight size={19} aria-hidden="true" /></button>
        <button type="button" aria-disabled={!canPlay} aria-label={countingDown ? 'Pause scene rotation' : canPlay ? 'Play scene rotation' : 'Scene rotation paused'} onClick={() => { if (canPlay) setPaused(!paused) }}>{countingDown ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}</button>
      </div>
    </div>
    <p className="visually-hidden" role="status">{announcement}</p>
  </section>
}
