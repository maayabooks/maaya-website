// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { BookPrice } from './BookPrice'

vi.mock('../../.cache/content/catalog.json', () => ({
  default: { bookPrices: { 1: { amountPaise: 79900, offerPaise: 64950 }, 2: { amountPaise: 49900 } } },
}))

afterEach(cleanup)

it('shows the struck-through regular price before the offer and omits unpriced books', () => {
  const { container, rerender } = render(<BookPrice bookId={1} />)
  expect(container.querySelector('del')?.textContent).toBe('₹799')
  expect(container.querySelector('del + strong')?.textContent).toBe('₹649.50')
  rerender(<BookPrice bookId={2} />)
  expect(container.querySelector('del')).toBeNull()
  expect(screen.getByText('₹499')).toBeTruthy()
  rerender(<BookPrice bookId={3} />)
  expect(container.querySelector('.book-price')).toBeNull()
})
