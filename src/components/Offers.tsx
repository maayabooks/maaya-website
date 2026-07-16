import { SiteLink as Link } from './SiteLink'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check, Copy, Tag, Truck, MapPin, House, Package } from 'lucide-react'
import { activeOffers, offers, type Offer, type OffersConfig } from '../lib/offers'
import shop from '../../.cache/content/shop.json'

function CouponTicket({ offer, labels }: { offer: Offer; labels: OffersConfig['labels'] }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (copyState === 'idle') return
    const timer = window.setTimeout(() => setCopyState('idle'), 4000)
    return () => window.clearTimeout(timer)
  }, [copyState])
  return <article className={`coupon-ticket coupon-${offer.theme}`}><div className="coupon-copy"><div className="eyebrow"><Tag size={13} />{offer.badge || 'A LITTLE EXTRA'}</div><h3>{offer.title}</h3><p>{offer.description}</p>{offer.terms && <details className="coupon-terms"><summary>{labels.terms}</summary><p>{offer.terms}</p></details>}<Link className="text-button" href={offer.cta.href} target={offer.cta.newTab ? '_blank' : undefined} rel={offer.cta.newTab ? 'noopener noreferrer' : undefined}>{offer.cta.label}<ArrowRight size={15} /></Link></div><div className="coupon-stub"><strong>{offer.highlight}</strong>{offer.code ? <><span>{labels.codeLabel}</span><code>{offer.code}</code><button className="coupon-copy-button" aria-label={labels.copyCode} onClick={async () => { try { await navigator.clipboard.writeText(offer.code); setCopyState('copied') } catch { setCopyState('failed') } }}>{copyState === 'copied' ? <Check size={14} /> : <Copy size={14} />}<span>{copyState === 'copied' ? 'Copied' : 'Copy code'}</span></button></> : <span>Ask us for details</span>}<span className="coupon-copy-status" role="status" aria-live="polite">{copyState === 'copied' ? labels.copied : copyState === 'failed' ? labels.copyFailed : ''}</span></div></article>
}
function CourierPanel() {
  const message = 'Hello! I would like to ask about courier delivery for books. Could you help me check availability, delivery charges and the estimated delivery time for my postcode?'
  const href = /^[1-9][0-9]{6,14}$/.test(shop.contact.whatsapp) ? `https://wa.me/${shop.contact.whatsapp}?text=${encodeURIComponent(message)}` : '/about#shop-info'
  return <aside className="courier-panel" aria-labelledby="courier-panel-title"><div className="eyebrow"><Truck size={17} />{shop.courier.badge}</div><div className="courier-route" aria-hidden="true"><span><MapPin size={27} strokeWidth={1.2} /><small>OUR SHELVES</small></span><div className="courier-route-line"><Package size={34} strokeWidth={1} /></div><span><House size={27} strokeWidth={1.2} /><small>YOUR DOOR</small></span></div><h3 id="courier-panel-title">{shop.courier.title}</h3><p>{shop.courier.summary}</p><div className="courier-panel-note">Tell us your title and postcode.<br />We’ll confirm the edition, delivery cost and timing.</div><Link className="primary-button" href={href} target={href.startsWith('https:') ? '_blank' : undefined} rel={href.startsWith('https:') ? 'noopener noreferrer' : undefined}>Ask about delivery<ArrowRight size={16} /></Link></aside>
}

export function Offers({ position, config: offersConfig = offers }: { position: string; config?: OffersConfig }) {
  const offers = offersConfig
  const reduced = useReducedMotion()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!offers.enabled || offers.position !== position) return
    const refresh = () => setNow(Date.now())
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [position, offers.enabled, offers.position])
  const visible = offers.position === position ? activeOffers(offers, now) : []
  return <AnimatePresence initial={false}>{visible.length > 0 && <motion.section key="offers" className={`offers-section offers-${position}`} aria-labelledby="offers-title" initial={false} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .25 }}>
    <div className="offers-heading">{offers.eyebrow && <div className="eyebrow">{offers.eyebrow}</div>}<h2 id="offers-title">{offers.title}</h2>{offers.description && <p>{offers.description}</p>}</div>
    <div className="perks-split"><div className="coupon-stack">{visible.map(offer => <CouponTicket labels={offers.labels} key={offer.id} offer={offer} />)}</div><CourierPanel /></div>
  </motion.section>}</AnimatePresence>
}
