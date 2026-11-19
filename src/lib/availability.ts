import { format, inquiry, shop, site } from '../content'
import type { Book } from '../books'

type InquiryConfig = typeof inquiry
type InquiryBook = Pick<Book, 'title' | 'author' | 'languageLabel'> & { id: number | string; genre?: string }

function availabilityMessage(books: InquiryBook[], config: InquiryConfig) {
  const uniqueBooks = [...new Map(books.map(book => [book.id, book])).values()]
  if (!uniqueBooks.length) return null
  const values = { brand: site.brand.name, count: uniqueBooks.length }
  const categoryLabels = [...new Set(uniqueBooks.flatMap(book => book.genre ? [book.genre] : []))]
  const body = [
    format(config.body.greeting, values),
    categoryLabels.length && uniqueBooks.length === 1
      ? "I'd like to buy the following book. Could you confirm whether it is available, along with the edition and price?"
      : format(config.body.introduction, values),
    uniqueBooks.map((book, index) => {
      const line = book.languageLabel ? config.body.bookLine : config.body.bookLine.replace(/\s*\(\{languages\}\)/g, '')
      return format(line, { ...values, number: index + 1, title: book.title, author: book.author, languages: book.languageLabel })
    }).join('\n'),
    ...(categoryLabels.length ? [`I'm also interested in other ${categoryLabels.join(' and ')} books. Could you share some of the titles you currently have in ${categoryLabels.length === 1 ? 'this category' : 'these categories'}, with their prices? I'd love to see what else I might like to buy.`] : []),
    ...(categoryLabels.length ? config.body.closing.slice(-1) : config.body.closing).map(line => format(line, values)),
  ].join('\n\n')
  return { body, values }
}

/** Opens a prepared chat; sending remains an explicit action in WhatsApp. */
export function buildAvailabilityUrl(books: InquiryBook[], config: InquiryConfig = inquiry): string | null {
  const message = availabilityMessage(books, config)
  if (!message || !/^[1-9][0-9]{6,14}$/.test(config.businessNumber)) return null
  return `https://wa.me/${config.businessNumber}?text=${encodeURIComponent(message.body)}`
}

/** Standard mailto handoff to the visitor's configured email app, without a download or new tab. */
export function buildEmailAvailabilityUrl(books: InquiryBook[], config: InquiryConfig = inquiry): string | null {
  const message = availabilityMessage(books, config)
  if (!message || !/^[^\s@<>,;:]+@[^\s@<>,;:]+\.[^\s@<>,;:]+$/.test(config.email.recipient)) return null
  const recipient = encodeURIComponent(config.email.recipient).replace('%40', '@')
  const subject = encodeURIComponent(format(config.email.subject, message.values))
  const body = encodeURIComponent(message.body.replace(/\r?\n/g, '\r\n'))
  return `mailto:${recipient}?subject=${subject}&body=${body}`
}

/** A category enquiry does not require selecting a particular title first. */
export function buildCategoryInquiryUrls(category: string, config: InquiryConfig = inquiry) {
  const body = `Hello ${site.brand.name}! I'm interested in ${category} books. What titles do you currently have available? Please share any recommendations, editions and prices. Thank you!`
  return buildInquiryLinks(body, `${category} book enquiry — ${site.brand.name}`, config.businessNumber, config.email.recipient)
}

export function buildShelfInquiryUrls({ title, author }: Pick<Book, 'title' | 'author'>) {
  return buildInquiryLinks(
    `Hi, I'd like to enquire about ${title} by ${author}.`,
    `Book enquiry: ${title}`,
    shop.contact.whatsapp,
    shop.contact.email,
  )
}

export function buildInquiryLinks(body: string, subject: string, businessNumber: string, emailAddress: string) {
  return {
    whatsapp: /^[1-9][0-9]{6,14}$/.test(businessNumber)
      ? `https://wa.me/${businessNumber}?text=${encodeURIComponent(body)}` : null,
    email: /^[^\s@<>,;:]+@[^\s@<>,;:]+\.[^\s@<>,;:]+$/.test(emailAddress)
      ? `mailto:${encodeURIComponent(emailAddress).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null,
  }
}
