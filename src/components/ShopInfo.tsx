import { SiteLink as Link } from './SiteLink'
import { ArrowUpRight, ArrowRight, Clock, Facebook, Instagram, Linkedin, Link2, MapPin, Mail, Phone, MessageCircle, Truck, Youtube, type LucideIcon } from 'lucide-react'
import content from '../../.cache/content/shop.json'
import { format, site } from '../content'
import { publicPath } from '../lib/site-url'

export type ShopContent = Omit<typeof content, 'contact' | 'visit'> & {
  contact: Omit<typeof content.contact, 'socials'> & { socials: { label: string; url: string }[] }
  visit: Omit<typeof content.visit, 'address' | 'hours' | 'coordinates'> & { address: string[]; hours: string[]; coordinates?: string }
}
const branded = (text: string) => format(text, { brand: site.brand.name })
const socialIcons = new Map([['facebook', Facebook], ['instagram', Instagram], ['linkedin', Linkedin], ['youtube', Youtube]])

function ShopDetailHeading({ icon: Icon, title, inline = false }: { icon: LucideIcon; title: string; inline?: boolean }) {
  const heading = <><Icon size={inline ? 17 : 21} aria-hidden="true" /><h3>{title}</h3></>
  return inline ? <div className="home-shop-detail-heading">{heading}</div> : heading
}

export function ShopFooterDetails() {
  const { visit } = content
  if (!visit.address.length && !visit.hours.length) return null
  return <div className="footer-visit">
    {visit.address.length > 0 && <div><strong>Visit the bookshop</strong><address>{visit.address.join(', ')}</address></div>}
    {visit.hours.length > 0 && <div><strong>{visit.hoursLabel}</strong>{visit.hours.map(line => <span key={line}>{line}</span>)}</div>}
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

export function ShopInfo({ detailed = false, data = content, showCourier = true, homeLayout = false }: { detailed?: boolean; data?: ShopContent; showCourier?: boolean; homeLayout?: boolean }) {
  const { contact, visit, courier } = data
  const contactLinkClass = homeLayout ? 'shop-contact-text-link' : 'shop-action-button'
  const phone = contact.phone && <Link className={contactLinkClass} href={`tel:${contact.phone.replace(/[ ()-]/g, '')}`}>
    {!homeLayout && <Phone size={16} aria-hidden="true" />}<span>{contact.phone}</span>{homeLayout && <Link2 size={14} aria-hidden="true" />}
  </Link>
  const email = contact.email && <Link className={contactLinkClass} href={`mailto:${contact.email}`}>
    {!homeLayout && <Mail size={16} aria-hidden="true" />}<span>{contact.email}</span>{homeLayout && <Link2 size={14} aria-hidden="true" />}
  </Link>
  const whatsapp = contact.whatsapp && <Link className="shop-action-button" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label={contact.whatsappLabel}>
    <MessageCircle size={18} aria-hidden="true" />{contact.whatsappLabel}<ArrowUpRight size={15} aria-hidden="true" />
  </Link>
  const mapQuery = visit.coordinates || visit.address.join(', ')
  const directions = visit.directionsUrl || (mapQuery && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapQuery))
  const staticLocation = homeLayout || !visit.mapEmbedUrl

  const visitPanel = <div className="shop-detail-block shop-visit-details">
    <ShopDetailHeading icon={staticLocation ? Clock : MapPin} title={staticLocation ? visit.hoursLabel : visit.title} inline={homeLayout} />
    <div className="shop-visit-meta">
      {!staticLocation && visit.address.length > 0 && <address>{visit.address.map(line => <span key={line}>{line}</span>)}</address>}
      {visit.hours.length > 0 ? <div className="shop-hours">
        {!staticLocation && <h4>{visit.hoursLabel}</h4>}
        {visit.hours.map(line => {
          if (!homeLayout) return <p key={line}>{line}</p>
          const [days, ...times] = line.split(' · ')
          return <p key={line}><strong>{days}</strong>{times.length > 0 && <> <span>{times.join(' · ')}</span></>}</p>
        })}
      </div> : <p>{visit.pending}</p>}
    </div>
    {directions && !staticLocation && <Link className="shop-action-button shop-directions-button" href={directions} target="_blank" rel="noopener noreferrer">{visit.directionsLabel}<ArrowUpRight size={16} aria-hidden="true" /></Link>}
  </div>

  const socials = <div className="shop-follow">
    {!homeLayout && <h4>{contact.socialTitle}</h4>}
    {contact.socials.length > 0 || (homeLayout && contact.whatsapp) ? <div className="shop-socials">
      {homeLayout && contact.whatsapp && <Link className="shop-action-button shop-social-button" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label={contact.whatsappLabel} title={contact.whatsappLabel}>
        <span className="shop-whatsapp-icon" aria-hidden="true"><MessageCircle size={20} /><Phone size={9} /></span>
      </Link>}
      {contact.socials.map(({ label, url }) => {
        const Icon = socialIcons.get(label.trim().toLowerCase()) ?? Link2
        return <Link className="shop-action-button shop-social-button" key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={homeLayout ? label : undefined} title={homeLayout ? label : undefined}>
          {homeLayout ? <Icon size={19} aria-hidden="true" /> : <>{label}<ArrowUpRight size={14} aria-hidden="true" /></>}
        </Link>
      })}
    </div> : <p className="shop-pending">{contact.socialPending}</p>}
  </div>
  const contactPanel = <div id="shop-contact" className="shop-detail-block shop-connect-details">
    <ShopDetailHeading icon={MessageCircle} title={homeLayout ? 'Contact' : contact.title} inline={homeLayout} />
    {!homeLayout && <p>{contact.description}</p>}
    <div className="shop-contact-methods">
      {phone || email || (!homeLayout && whatsapp) ? <div className="shop-contact-links">{phone}{email}{!homeLayout && whatsapp}</div>
        : <p className="shop-pending">{contact.pending}</p>}
      {socials}
    </div>
  </div>

  const mapArtwork = <>
    <img src={publicPath('/chennai-area-preview.webp')} alt="" loading="lazy" width="620" height="620" />
    <span className="shop-map-pin" aria-hidden="true"><MapPin size={24} /><span>Chennai area map</span></span>
  </>
  const homeMap = directions
    ? <Link className="shop-map-art" href={directions} target="_blank" rel="noopener noreferrer" aria-label="Open in Maps">
      {mapArtwork}
      <span className="home-button shop-map-button">Open in Maps<ArrowUpRight size={16} aria-hidden="true" /></span>
    </Link>
    : <div className="shop-map-art">{mapArtwork}</div>

  const mapButton = directions && <Link className="home-button shop-map-button" href={directions} target="_blank" rel="noopener noreferrer">Open in Maps<ArrowUpRight size={16} aria-hidden="true" /></Link>
  const map = <div className={staticLocation ? 'shop-map shop-static-location' : 'shop-map'}>
    {!staticLocation ? <iframe src={visit.mapEmbedUrl} title={visit.mapTitle} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /> :
      <div className="shop-location-card">
        {homeLayout ? <ShopDetailHeading icon={MapPin} title="Address" inline />
          : <div className="shop-location-label"><MapPin size={19} aria-hidden="true" /><strong>Map and directions</strong></div>}
        {visit.address.length > 0 ? <address>{visit.address.map(line => <span key={line}>{line}</span>)}</address> : <p>{visit.mapPending}</p>}
        {!homeLayout && mapButton}
      </div>}
  </div>

  const storyLink = !detailed && <Link href="/about" className={homeLayout ? 'home-inline-link' : 'text-button'}>{data.storyLink}<ArrowRight size={17} aria-hidden="true" /></Link>
  return <section id="shop-info" className={homeLayout ? 'shop-info home-section' : 'shop-info'} aria-labelledby="shop-info-title">
    {homeLayout ? <>
      <header className="home-section-heading home-shop-heading">
        <div>
          <div className="eyebrow">{data.eyebrow}</div>
          <h2 id="shop-info-title">{data.title}</h2>
        </div>
        {storyLink}
      </header>
      <div className="home-visit-layout">
        <div className="shop-intro home-visit-copy">
          <p>{branded(data.intro)}</p>
          <div className="home-shop-directory">
            <div className="home-shop-location">
              {map}
              {visitPanel}
              {contactPanel}
            </div>
          </div>
        </div>
        {homeMap}
      </div>
    </> : <>
      <div className="shop-intro">
        <div><div className="eyebrow">{data.eyebrow}</div><h2 id="shop-info-title">{data.title}</h2><p>{branded(data.intro)}</p></div>
        {storyLink}
      </div>
      <div className="shop-visit-grid">
        <div className="shop-details">{visitPanel}{contactPanel}</div>
        {map}
      </div>
    </>}
    {!homeLayout && showCourier && <div className="shop-courier"><Truck size={30} strokeWidth={1.3} aria-hidden="true" /><div><div className="eyebrow">{courier.badge}</div><h3>{courier.title}</h3><p>{courier.summary}</p>{detailed && <p>{courier.details}</p>}</div><Link className="text-button" href="/collection">{courier.linkLabel}<ArrowRight size={17} /></Link></div>}
  </section>
}
