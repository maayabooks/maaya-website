import { ArrowRight } from 'lucide-react'
import { about, format, pages, shop, site } from '../content'
import { publicPath } from '../lib/site-url'
import { ShopInfo } from './ShopInfo'
import { SiteLink as Link } from './SiteLink'

const withBrand = (text: string) => format(text, { brand: site.brand.name })

export function OurStory() {
  const [opening, invitation, shopToday] = about.story.paragraphs

  return <div className="our-story">
    <header className="our-story-spread our-story-opening">
      <div className="our-story-copy">
        <div className="eyebrow" data-scroll-reveal>{pages.about.label}</div>
        <h1 data-scroll-reveal>{pages.about.title}</h1>
        <p data-scroll-reveal>{withBrand(opening)}</p>
      </div>
      <img data-scroll-reveal src={publicPath('/assets/maaya-shop-counter.webp')} alt="Two books and a paper-wrapped parcel on a sunlit bookshop counter" fetchPriority="high" />
    </header>

    <section className="our-story-spread our-story-spread-reversed" aria-labelledby="story-invitation-title">
      <div className="our-story-copy">
        <div className="eyebrow" data-scroll-reveal>{shop.chapters[0]?.label}</div>
        <h2 data-scroll-reveal id="story-invitation-title">{about.story.title.join(' ')}</h2>
        {invitation && <p data-scroll-reveal>{withBrand(invitation)}</p>}
      </div>
      <img data-scroll-reveal src={publicPath('/assets/maaya-daylight.webp')} alt="An open book on a wooden bench shaded by ferns" loading="lazy" decoding="async" />
    </section>

    <section className="our-story-spread" aria-labelledby="story-today-title">
      <div className="our-story-copy">
        <div className="eyebrow" data-scroll-reveal>{shop.chapters[1]?.label}</div>
        <h2 data-scroll-reveal id="story-today-title">{shop.chapters[1]?.title ?? 'A shelf to make your own.'}</h2>
        {shopToday && <p data-scroll-reveal>{withBrand(shopToday)}</p>}
        <Link data-scroll-reveal className="home-inline-link" href="/collection">{about.story.linkLabel}<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <img data-scroll-reveal src={publicPath('/assets/maaya-journal-desk.webp')} alt="An open notebook with a fountain pen on a desk by the window" loading="lazy" decoding="async" />
    </section>

    <ShopInfo homeLayout detailed />
    <section className="faq" aria-labelledby="story-faq-title">
      <div>
        <div className="eyebrow" data-scroll-reveal>{about.faq.eyebrow}</div>
        <h2 data-scroll-reveal id="story-faq-title">{about.faq.title}</h2>
      </div>
      <div>{about.faq.items.map(({ question, answer }) => <details key={question} data-scroll-reveal>
        <summary>{question}<span aria-hidden="true">+</span></summary>
        <p>{withBrand(answer)}</p>
      </details>)}</div>
    </section>
  </div>
}
