// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { TypewriterTitle } from './TypewriterTitle'

const motion = vi.hoisted(() => ({ reduced: false }))
vi.mock('motion/react', () => ({ useReducedMotion: () => motion.reduced }))
afterEach(() => { cleanup(); vi.useRealTimers(); motion.reduced = false })

it('erases and types a new category while exposing the complete title to assistive technology', () => {
  vi.useFakeTimers()
  const view = render(<h2><TypewriterTitle text="Fiction" /></h2>)
  view.rerender(<h2><TypewriterTitle text="Poetry & essays" /></h2>)
  expect(screen.getByRole('heading').querySelector('.visually-hidden')?.textContent).toBe('Poetry & essays')
  act(() => vi.advanceTimersByTime(24))
  expect(document.querySelector('.typewriter-title')?.textContent).toBe('Fictio')
  view.rerender(<h2><TypewriterTitle text="Nature" /></h2>)
  act(() => vi.advanceTimersByTime(1000))
  expect(document.querySelector('.typewriter-title')?.textContent).toBe('Nature')
  view.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('changes titles immediately when reduced motion is enabled', () => {
  motion.reduced = true
  const view = render(<TypewriterTitle text="Fiction" />)
  view.rerender(<TypewriterTitle text="History" />)
  expect(document.querySelector('.typewriter-title')?.textContent).toBe('History')
})
