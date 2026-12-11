import { ArrowDown, ArrowLeft, ArrowUp, GripVertical, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HeroSceneContent } from '../components/HeroSceneContent'
import { defaultSceneSettings, getHomeScenes, homeScenes, type HomeScene, type SceneCopy } from '../home-scenes'
import { publicPath } from '../lib/site-url'
import { collectionGenres } from '../collection-categories'
import { field, reorder, type Catalogue, type Homepage, type SceneUpload } from './types'
import { StudioForm, useStudioDrafts } from './StudioForm'
import { readImage, StudioImageField } from './StudioImageField'
import styles from './Studio.module.css'

const palettes: Record<HomeScene['palette'], string> = {
  midnight: 'Midnight blue',
  ochre: 'Warm ochre',
  olive: 'Olive',
  forest: 'Forest green',
  ink: 'Indigo',
}

function ScenePreview({ scene, imageSrc }: { scene: HomeScene; imageSrc?: string }) {
  return <div className={styles.heroPreview + ' scene-palette-' + scene.palette}>
    <div className="scene-panel"><HeroSceneContent scene={scene} imageSrc={imageSrc} /></div>
  </div>
}

export function HeroWorkspace({ catalogue, home, revision, save }: {
  catalogue: Catalogue
  home: Homepage
  revision: string
  save: (home: Homepage, upload?: SceneUpload[]) => Promise<boolean>
}) {
  const genres = collectionGenres(catalogue.genres)
  const settings = home.scenes ?? defaultSceneSettings
  const [selected, setSelected] = useState<string | null>(null)
  const [order, setOrder] = useState<readonly string[] | null>(null)
  const dragged = useRef<string | null>(null)
  const { guard, track } = useStudioDrafts()
  const scenes = getHomeScenes(order ? { ...settings, featured: order } : settings, genres)
  const active = scenes.find(scene => scene.id === selected)
  const available = genres.filter(genre => !settings.featured.includes(genre.id) || genre.id === selected)
  const hasNewCategory = genres.some(genre => !settings.featured.includes(genre.id))
  const orderChanged = !!order && order.some((id, index) => id !== settings.featured[index])

  useEffect(() => {
    track('hero-order', order && orderChanged ? () => async () => {
      const saved = await save({ ...home, scenes: { ...settings, featured: order } })
      if (saved) setOrder(null)
      return saved
    } : null)
    return () => track('hero-order', null)
  }, [home, order, orderChanged, save, settings, track])

  if (selected !== null) return <>
    <div className={styles.journalToolbar}>
      <button type="button" onClick={() => guard(() => setSelected(null), 'hero-slide')}><ArrowLeft size={17} aria-hidden="true" />All slides</button>
    </div>
    <HeroEditor key={selected + ':' + revision} active={active} copy={settings.copy[selected]} available={available} save={async (category, copy, upload) => {
      const featured = active ? settings.featured.map(id => id === selected ? category : id) : [...settings.featured, category]
      const saved = await save({ ...home, scenes: { featured, copy: { ...settings.copy, [category]: copy } } }, upload ? [upload] : undefined)
      if (saved) setSelected(category)
      return saved
    }} />
  </>

  return <>
    <div className={styles.heroLibraryHeading}>
      <h1>Hero</h1>
      {order ? <div className={styles.actions}>
        <button type="button" onClick={() => setOrder(null)}>Cancel</button>
        <button type="button" className={styles.saveButton} onClick={async () => {
          if (!orderChanged || await save({ ...home, scenes: { ...settings, featured: order } })) setOrder(null)
        }}>Save order</button>
      </div> : <button type="button" onClick={() => setOrder(settings.featured)}>Edit order</button>}
    </div>
    {order && <p className={styles.hint}>Drag slides into order or use the arrow buttons. The first slide opens the homepage.</p>}
    <ol className={styles.heroLibrary} aria-label="Hero slides">
      {scenes.map((scene, index) => <li key={scene.id} draggable={!!order} onDragStart={event => {
        if (!order) return
        dragged.current = scene.id
        event.dataTransfer.setData('text/plain', scene.id)
        event.dataTransfer.effectAllowed = 'move'
      }} onDragEnd={() => { dragged.current = null }} onDragOver={event => {
        if (!order || !dragged.current) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }} onDrop={event => {
        if (!order || !dragged.current) return
        event.preventDefault()
        const next = order.filter(id => id !== dragged.current)
        next.splice(index, 0, dragged.current)
        setOrder(next)
        dragged.current = null
      }}>
        {order ? <div className={styles.heroSortCard}>
          <ScenePreview scene={scene} imageSrc={publicPath('/' + scene.image)} />
          <div className={styles.heroSortControls}>
            <GripVertical size={18} aria-hidden="true" />
            <span>{index + 1}. {scene.label}</span>
            <button type="button" aria-label={'Move ' + scene.label + ' earlier'} disabled={index === 0} onClick={() => setOrder(reorder(order, index, index - 1))}><ArrowUp size={17} aria-hidden="true" /></button>
            <button type="button" aria-label={'Move ' + scene.label + ' later'} disabled={index === scenes.length - 1} onClick={() => setOrder(reorder(order, index, index + 1))}><ArrowDown size={17} aria-hidden="true" /></button>
          </div>
        </div> : <button type="button" className={styles.heroCard} aria-label={'Open ' + scene.label + ' slide'} onClick={() => setSelected(scene.id)}>
          <ScenePreview scene={scene} imageSrc={publicPath('/' + scene.image)} />
        </button>}
      </li>)}
      {!order && hasNewCategory && <li><button type="button" className={styles.journalAdd} onClick={() => setSelected('')}><Plus size={28} aria-hidden="true" />Add slide</button></li>}
    </ol>
  </>
}

function HeroEditor({ active, copy, available, save }: {
  active?: HomeScene
  copy?: SceneCopy
  available: readonly { id: string; label: string }[]
  save: (category: string, copy: SceneCopy, upload?: SceneUpload) => Promise<boolean>
}) {
  const [draft, setDraft] = useState({
    category: active?.id ?? '',
    title: active?.title ?? '',
    description: active?.description ?? '',
    action: copy?.action ?? '',
    palette: active?.palette ?? 'midnight',
    alt: copy?.image?.alt ?? '',
  })
  const [imageUrl, setImageUrl] = useState('')
  const [error, setError] = useState('')
  const imageSrc = imageUrl || (active && publicPath('/' + active.image))
  const label = available.find(genre => genre.id === draft.category)?.label
  const preset = homeScenes.find(entry => entry.id === draft.category && entry.label === label)
  const browseLabel = preset?.action ?? (label ? 'Browse ' + label : 'Browse category')
  const scene: HomeScene = {
    id: draft.category, label: label ?? 'Category', title: draft.title || 'Your headline',
    action: draft.action || browseLabel,
    description: draft.description, palette: draft.palette, image: '', alt: imageUrl ? draft.alt : active?.alt ?? '',
  }

  return <div className={styles.journalSplit}>
    <section className={styles.panel} aria-labelledby="hero-editor-heading">
      <h2 id="hero-editor-heading">{active ? 'Edit slide' : 'Create a slide'}</h2>
      <StudioForm id="hero-slide" recoveryKey={'hero-slide:' + (active?.id ?? 'new')} onDraft={data => setDraft({
        category: field(data, 'category'), title: field(data, 'title'), description: field(data, 'description'),
        action: field(data, 'action'), palette: field(data, 'palette') as HomeScene['palette'], alt: field(data, 'alt'),
      })} save={async data => {
        const category = field(data, 'category')
        const file = data.get('image')
        const alt = field(data, 'alt')
        let upload: SceneUpload | undefined
        try {
          if (file instanceof File && file.name) upload = { target: 'hero', slug: category, base64: await readImage(file), alt }
        } catch { setError('The selected image could not be read. Choose it again.'); return false }
        setError('')
        const action = field(data, 'action')
        return save(category, {
          title: field(data, 'title'), description: field(data, 'description'), ...(action && { action }),
          palette: field(data, 'palette') as HomeScene['palette'],
          ...(!upload && copy?.image && { image: { ...copy.image, alt } }),
          ...(!upload && !copy?.image && active && { artwork: copy?.artwork ?? homeScenes.find(entry => entry.image === active.image)?.id }),
        }, upload)
      }}>
        <label>Bestsellers category<select name="category" defaultValue={active?.id ?? ''} required>
          <option value="">Choose a category</option>
          {available.map(genre => <option key={genre.id} value={genre.id}>{genre.label}</option>)}
        </select></label>
        <label>Headline<input name="title" defaultValue={active?.title} maxLength={60} required /></label>
        <label>Description<textarea name="description" defaultValue={active?.description} rows={3} maxLength={240} required /></label>
        <label>Button label<input name="action" defaultValue={copy?.action} maxLength={55} placeholder={browseLabel} /></label>
        <label>Accent colour<select name="palette" defaultValue={active?.palette ?? 'midnight'}>
          {Object.entries(palettes).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
        <fieldset className={styles.imageFields}>
          <legend>Slide artwork</legend>
          <StudioImageField name="image" label="Slide artwork" image={imageSrc} onPreview={setImageUrl} required={!active} />
          {(imageUrl || copy?.image) && <label>Image alt text<input name="alt" maxLength={200} defaultValue={copy?.image?.alt} required /></label>}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <button type="submit">{active ? 'Save slide' : 'Create slide'}</button>
      </StudioForm>
    </section>
    <section className={styles.journalPreview} aria-labelledby="hero-preview-heading">
      <header><h2 id="hero-preview-heading">Live preview</h2></header>
      <ScenePreview scene={scene} imageSrc={imageSrc} />
    </section>
  </div>
}
