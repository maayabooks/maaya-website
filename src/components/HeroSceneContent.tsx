import { ArrowDown } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { HomeScene } from '../home-scenes'
import { SiteLink as Link } from './SiteLink'

export function HeroSceneContent({ scene, imageSrc, priority, onBrowse }: {
  scene: HomeScene
  imageSrc?: string
  priority?: 'high' | 'low'
  onBrowse?: (event: MouseEvent<HTMLAnchorElement>, id: string) => void
}) {
  const primary = <>{scene.action}<ArrowDown size={16} aria-hidden="true" /></>
  const Heading = onBrowse ? 'h2' : 'h3'
  return <>
    <div className="scene-artwork">
      {imageSrc && <img key={imageSrc} src={imageSrc} alt={scene.alt} draggable={onBrowse ? undefined : false} width="1200" height="800" fetchPriority={priority} onError={event => { event.currentTarget.hidden = true }} />}
    </div>
    <div className="scene-copy">
      <span className="scene-category">{scene.label}</span>
      <Heading>{scene.title}</Heading>
      <p>{scene.description}</p>
      <div className="scene-actions">
        {onBrowse ? <>
          <Link href="#best-sellers" className="scene-primary" onClick={event => onBrowse(event, scene.id)}>{primary}</Link>
          <Link href="/collection" className="scene-secondary">Browse all books</Link>
        </> : <>
          <span className="scene-primary">{primary}</span>
          <span className="scene-secondary">Browse all books</span>
        </>}
      </div>
    </div>
  </>
}
