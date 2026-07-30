import catalog from '../../.cache/content/catalog.json'

export type PriceTable = Record<string, { amountPaise: number; offerPaise?: number }>

const bookPrices = (catalog as { bookPrices?: PriceTable }).bookPrices ?? {}
const wholeRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 })
const rupeesWithPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const formatPrice = (paise: number) => (paise % 100 ? rupeesWithPaise : wholeRupees).format(paise / 100)

export const hasBookPrice = (bookId: string | number) => Object.hasOwn(bookPrices, String(bookId))

export function BookPrice({ bookId }: { bookId: string | number }) {
  const price = bookPrices[String(bookId)]
  if (!price) return null
  const regular = formatPrice(price.amountPaise)
  const offer = price.offerPaise && formatPrice(price.offerPaise)
  return <p className="book-price">{offer ? <>
    <del aria-label={'Regular price ' + regular}>{regular}</del>
    <strong aria-label={'Offer price ' + offer}>{offer}</strong>
  </> : <strong>{regular}</strong>}</p>
}
