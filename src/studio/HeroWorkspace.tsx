import { useState } from 'react'
import { defaultSceneSettings, getHomeScenes, homeScenes } from '../home-scenes'
import { publicPath } from '../lib/site-url'
import { studioGenres } from './BooksWorkspace'
import { field, reorder, type Catalogue, type Homepage } from './types'
import { StudioForm, useStudioDrafts } from './StudioForm'
import styles from './Studio.module.css'

export function HeroWorkspace({ catalogue, home, save }: { catalogue: Catalogue; home: Homepage; save: (home: Homepage) => Promise<boolean> }) {
  const genres = studioGenres(catalogue)
  const settings = home.scenes ?? defaultSceneSettings
  const scenes = getHomeScenes(settings, genres)
  const [selected, setSelected] = useState(scenes[0].id)
  const { guard } = useStudioDrafts()
  const select = (id: string) => {
    if (id !== selected) guard(() => setSelected(id), 'hero-slide')
  }
  const active = scenes.find(scene => scene.id === selected)
  const available = genres.filter(genre => !settings.featured.includes(genre.id) || genre.id === selected)
  const index = settings.featured.indexOf(selected)

  return <div className={styles.columns}>
    <section className={styles.panel}>
      <h2>Hero carousel</h2>
      <label>Slide<select value={selected} onChange={event => select(event.target.value)}>
        {scenes.map(scene => <option key={scene.id} value={scene.id}>{scene.label}</option>)}
        <option value="">Create a slide…</option>
      </select></label>
      <ol className={styles.list}>
        {scenes.map(scene => <li key={scene.id}><button type="button" onClick={() => select(scene.id)} aria-pressed={selected === scene.id}>{scene.label}</button></li>)}
      </ol>
      {active && <div className={styles.actions}>
        <button type="button" disabled={index <= 0} onClick={() => void save({ ...home, scenes: { ...settings, featured: reorder(settings.featured, index, index - 1) } })}>Move slide up</button>
        <button type="button" disabled={index >= settings.featured.length - 1} onClick={() => void save({ ...home, scenes: { ...settings, featured: reorder(settings.featured, index, index + 1) } })}>Move slide down</button>
      </div>}
    </section>
    <section className={styles.panel}>
      <h2>{active ? 'Edit slide' : 'Create a slide'}</h2>
      <p>The selected category is also the shelf that opens in Bestsellers.</p>
      {!available.length ? <p>Each catalogue category already has a slide. Add a category in Books to create another.</p> : <HeroForm
        key={selected} active={active} artwork={settings.copy[selected]?.artwork} action={settings.copy[selected]?.action}
        available={available} onSave={async data => {
          const category = field(data, 'category')
          const artwork = homeScenes.find(scene => scene.id === field(data, 'artwork'))?.id
          const action = field(data, 'action')
          const featured = active ? settings.featured.map(id => id === selected ? category : id) : [...settings.featured, category]
          const copy = { ...settings.copy, [category]: { title: field(data, 'title'), description: field(data, 'description'), artwork, ...(action ? { action } : {}) } }
          const saved = await save({ ...home, scenes: { featured, copy } })
          if (saved) setSelected(category)
          return saved
        }} />}
    </section>
  </div>
}

function HeroForm({ active, artwork, action, available, onSave }: {
  active?: ReturnType<typeof getHomeScenes>[number]
  artwork?: (typeof homeScenes)[number]['id']
  action?: string
  available: readonly { id: string; label: string }[]
  onSave: (data: FormData) => Promise<boolean>
}) {
  const [title, setTitle] = useState(active?.title ?? '')
  const [description, setDescription] = useState(active?.description ?? '')
  const [category, setCategory] = useState(active?.id ?? '')
  const [image, setImage] = useState(artwork ?? homeScenes.find(scene => scene.id === active?.id)?.id ?? homeScenes[0].id)
  const preset = homeScenes.find(scene => scene.id === image) ?? homeScenes[0]
  const label = available.find(genre => genre.id === category)?.label

  return <StudioForm id="hero-slide" save={onSave}>
    <label>Bestsellers category<select name="category" required value={category} onChange={event => setCategory(event.target.value)}>
      <option value="">Choose a category</option>
      {available.map(genre => <option key={genre.id} value={genre.id}>{genre.label}</option>)}
    </select></label>
    <label>Headline<input name="title" value={title} onChange={event => setTitle(event.target.value)} maxLength={60} required /></label>
    <label>Description<textarea name="description" value={description} onChange={event => setDescription(event.target.value)} rows={3} maxLength={240} required /></label>
    <label>Button label<input name="action" defaultValue={action} maxLength={55} placeholder={label ? 'Browse ' + label : 'Browse category'} /></label>
    <label>Artwork and palette<select name="artwork" value={image} onChange={event => {
      const next = homeScenes.find(scene => scene.id === event.target.value)
      if (next) setImage(next.id)
    }}>{homeScenes.map(scene => <option key={scene.id} value={scene.id}>{scene.label}</option>)}</select></label>
    <div className={styles.scene + ' scene-palette-' + preset.palette}>
      <div><small>{label ?? 'Scene preview'}</small><h3>{title || 'Your headline'}</h3><p>{description}</p></div>
      <img src={publicPath('/' + preset.image)} alt={preset.alt} />
    </div>
    <button type="submit">{active ? 'Save slide' : 'Create slide'}</button>
  </StudioForm>
}
