import type { PublisherBook } from '../home-shelf-picks'
import { publicPath } from '../lib/site-url'

export function PublisherCover({ book, className }: { book: PublisherBook; className?: string }) {
  return <img className={className} src={publicPath('/home-covers/' + book.coverFile)} alt={'Cover of ' + book.title} width="240" height="360" loading="lazy" decoding="async" />
}
