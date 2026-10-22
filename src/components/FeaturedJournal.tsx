import { ArrowUpRight } from 'lucide-react'
import { SiteLink as Link } from './SiteLink'
import { home, pages } from '../content'
import { JournalIndex } from './JournalIndex'

const journal: typeof home.journal & { sectionTitle?: string } = home.journal

export function FeaturedJournal() {
  return <section id="shop-journal" className="home-journal-feature home-section" aria-labelledby="home-journal-title">
    <div className="home-section-heading" data-scroll-reveal>
      <div>
        <div className="eyebrow">{pages.journal.label}</div>
        <h2 id="home-journal-title">{journal.sectionTitle ?? pages.journal.title}</h2>
      </div>
      <Link href="/journal" className="home-inline-link">All journal entries<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <JournalIndex preview />
  </section>
}
