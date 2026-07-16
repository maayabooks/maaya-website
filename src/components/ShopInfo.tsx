import { SiteLink as Link } from './SiteLink'
import { ArrowUpRight, ArrowRight, Clock, MapPin, Mail, Phone, MessageCircle, Ticket, Truck } from 'lucide-react'
import content from '../../.cache/content/shop.json'
import { format, site } from '../content'

export type ShopContent = Omit<typeof content, 'contact' | 'visit'> & {
  contact: Omit<typeof content.contact, 'socials'> & { socials: { label: string; url: string }[] }
  visit: Omit<typeof content.visit, 'address' | 'hours' | 'coordinates'> & { address: string[]; hours: string[]; coordinates?: string }
}
const branded = (text: string) => format(text, { brand: site.brand.name })

function DemoBadge({ visible }: { visible: boolean }) {
  return visible ? <span className="shop-demo-badge">Demo</span> : null
}

export function ShopFooterDetails() {
  const { visit } = content
  if (!visit.address.length && !visit.hours.length) return null
  return <div className="footer-visit">
    {visit.address.length > 0 && <div><strong>Visit the bookshop</strong> <DemoBadge visible={Boolean(content.demoNotice)} /><address>{visit.address.join(', ')}</address></div>}
    {visit.hours.length > 0 && <div><strong>{visit.hoursLabel}</strong> <DemoBadge visible={Boolean(content.demoNotice)} />{visit.hours.map(line => <span key={line}>{line}</span>)}</div>}
  </div>
}

export function ShopChapters() {
  return <section className="shop-chapters" aria-label="Our story in more detail">
    {content.chapters.map(chapter => <article key={chapter.label}>
      <div className="eyebrow">{chapter.label}</div>
      <h2>{chapter.title}</h2><p>{branded(chapter.text)}</p>
    </article>)}
  </section>
}

export function ShopInfo({ detailed = false, data = content, showCourier = true, showOfferEnquiries = false }: { detailed?: boolean; data?: ShopContent; showCourier?: boolean; showOfferEnquiries?: boolean }) {
  const { contact, visit, courier } = data
  const hasContact = contact.phone || contact.email || contact.whatsapp
  const demo = Boolean(data.demoNotice)
  const mapQuery = visit.coordinates || visit.address.join(', ')
  const directions = visit.directionsUrl || (mapQuery && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapQuery))
  const staticLocation = showOfferEnquiries || !visit.mapEmbedUrl

  const visitPanel = <div className="shop-detail-block shop-visit-details">
    {staticLocation ? <><Clock size={21} aria-hidden="true" /><h3>{visit.hoursLabel} <DemoBadge visible={demo && visit.hours.length > 0} /></h3></> : <><MapPin size={21} aria-hidden="true" /><h3>{visit.title}</h3></>}
    <div className="shop-visit-meta">
      {!staticLocation && visit.address.length > 0 && <address><DemoBadge visible={demo} />{visit.address.map(line => <span key={line}>{line}</span>)}</address>}
      {visit.hours.length > 0 ? <div className="shop-hours">{!staticLocation && <h4>{visit.hoursLabel} <DemoBadge visible={demo} /></h4>}{visit.hours.map(line => <p key={line}>{line}</p>)}</div> : <p>{visit.pending}</p>}
    </div>
    {directions && !staticLocation && <Link className="shop-action-button shop-directions-button" href={directions} target="_blank" rel="noopener noreferrer">{visit.directionsLabel}<ArrowUpRight size={16} aria-hidden="true" /></Link>}
  </div>

  const contactPanel = <div id="shop-contact" className="shop-detail-block shop-connect-details">
    <MessageCircle size={21} aria-hidden="true" /><h3>{contact.title}</h3><p>{contact.description}</p>
    {hasContact ? <div className="shop-contact-links">
      {contact.phone && <Link className="shop-action-button" href={`tel:${contact.phone.replace(/[ ()-]/g, '')}`}><Phone size={16} aria-hidden="true" />{contact.phone}{' '}<DemoBadge visible={demo} /></Link>}
      {contact.email && <Link className="shop-action-button" href={`mailto:${contact.email}`}><Mail size={16} aria-hidden="true" />{contact.email}{' '}<DemoBadge visible={demo} /></Link>}
      {contact.whatsapp && <Link className="shop-action-button" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" />{contact.whatsappLabel}<ArrowUpRight size={15} aria-hidden="true" />{' '}<DemoBadge visible={demo} /></Link>}
    </div> : <p className="shop-pending">{contact.pending}</p>}
    <div className="shop-follow">
      <h4>{contact.socialTitle} <DemoBadge visible={demo && contact.socials.length > 0} /></h4>
      {contact.socials.length > 0 ? <div className="shop-socials">{contact.socials.map(social => <Link className="shop-action-button shop-social-button" key={social.url} href={social.url} target="_blank" rel="noopener noreferrer">{social.label}<ArrowUpRight size={14} /></Link>)}</div> : <p className="shop-pending">{contact.socialPending}</p>}
    </div>
  </div>

  const map = <div className={staticLocation ? 'shop-map shop-static-location' : 'shop-map'}>
    {!staticLocation ? <iframe src={visit.mapEmbedUrl} title={visit.mapTitle} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /> :
      <div className="shop-location-card">
        <div className="shop-location-label"><MapPin size={19} aria-hidden="true" /><strong>Map and directions</strong><DemoBadge visible={demo && Boolean(directions)} /></div>
        {visit.address.length > 0 ? <address>{visit.address.map(line => <span key={line}>{line}</span>)}<DemoBadge visible={demo} /></address> : <p>{visit.mapPending}</p>}
        {directions && <Link className="home-button shop-map-button" href={directions} target="_blank" rel="noopener noreferrer">Open in Maps<ArrowUpRight size={16} aria-hidden="true" /></Link>}
      </div>}
  </div>

  const notice = data.demoNotice && <p className="shop-demo-notice">{data.demoNotice}</p>
  const storyLink = !detailed && <Link href="/about" className="text-button">{data.storyLink}<ArrowRight size={17} /></Link>
  return <section id="shop-info" className={showOfferEnquiries ? 'shop-info home-section' : 'shop-info'} aria-labelledby="shop-info-title">
    {!showOfferEnquiries && notice}
    <div className="shop-intro">
      {showOfferEnquiries && <img className="story-photo" src={(process.env.NEXT_PUBLIC_BASE_PATH || '') + '/margin-shop-counter.webp'} width="1200" height="800" alt="A book wrapped in paper and twine on a wooden bookshop counter" loading="lazy" />}
      <div><div className="eyebrow">{data.eyebrow}</div><h2 id="shop-info-title">{data.title}</h2><p>{branded(data.intro)}</p>{showOfferEnquiries && storyLink}</div>
      {!showOfferEnquiries && storyLink}
    </div>
    {showOfferEnquiries && notice}
    {showOfferEnquiries ? <div className="home-shop-directory">
      <div className="home-shop-location">{map}{visitPanel}</div>
      <div className="home-shop-connect">{contactPanel}</div>
    </div> : <div className="shop-visit-grid">
      <div className="shop-details">{visitPanel}{contactPanel}</div>
      {map}
    </div>}
    {showOfferEnquiries ? <div className="home-shop-services">
      <div><Ticket size={27} strokeWidth={1.5} aria-hidden="true" /><h3>Coupons and offers</h3><p>Ask the shop which promotions apply to the books you’re interested in.</p><Link className="home-inline-link" href="#shop-contact">Ask about an offer</Link></div>
      {showCourier && <div><Truck size={27} strokeWidth={1.5} aria-hidden="true" /><h3>Courier delivery</h3><p>{courier.summary}</p><Link className="home-inline-link" href="#shop-contact">Ask about delivery</Link></div>}
    </div> : showCourier && <div className="shop-courier"><Truck size={30} strokeWidth={1.3} aria-hidden="true" /><div><div className="eyebrow">{courier.badge}</div><h3>{courier.title}</h3><p>{courier.summary}</p>{detailed && <p>{courier.details}</p>}</div><Link className="text-button" href="/collection">{courier.linkLabel}<ArrowRight size={17} /></Link></div>}
  </section>
}
