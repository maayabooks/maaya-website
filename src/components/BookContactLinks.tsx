import { Mail, MessageCircle, Phone } from 'lucide-react'
import { SiteLink as Link } from './SiteLink'

export function BookContactLinks({ title, whatsapp, email }: { title: string; whatsapp: string | null; email: string | null }) {
  return <>
    {whatsapp && <Link className="catalogue-contact-button catalogue-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Enquire about ${title} on WhatsApp`} title="WhatsApp">
      <span className="catalogue-whatsapp-icon" aria-hidden="true"><MessageCircle size={18} /><Phone size={9} /></span>
    </Link>}
    {email && <Link className="catalogue-contact-button catalogue-email" href={email} aria-label={`Enquire about ${title} by email`} title="Email">
      <Mail size={18} aria-hidden="true" />
    </Link>}
  </>
}
