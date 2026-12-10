import Link from 'next/link'
import type { ComponentProps } from 'react'
export function SiteLink({ href = '', prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) {
  const destination = href.startsWith('#/') ? href.slice(1) : href
  return destination.startsWith('/') && !destination.startsWith('//')
    ? <Link {...props} href={destination} scroll={false} prefetch={prefetch} />
    : <a {...props} href={destination} />
}
