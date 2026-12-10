import type { PublisherBook } from '../home-shelf-picks'
import { bookCoverImages } from '../books'
import { publicPath } from '../lib/site-url'

export function PublisherCover({ book, className, image = bookCoverImages[book.id] }: { book: PublisherBook; className?: string; image?: string }) {
  return <img className={className} src={publicPath(image ? '/' + image : '/assets/home-covers/' + book.coverFile)} alt={'Cover of ' + book.title} width="240" height="360" loading="lazy" decoding="async" />
}
