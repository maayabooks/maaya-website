// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { FeaturedJournal } from './FeaturedJournal'
import { home } from '../content'

afterEach(cleanup)

it('shows the featured article and journal index immediately', () => {
  render(<FeaturedJournal />)
  expect(screen.getByRole('heading', { level: 2, name: 'The journal' })).toBeTruthy()
  expect(screen.getByText(home.journal.sectionIntro)).toBeTruthy()
  expect(screen.getByRole('heading', { name: home.journal.titleLine })).toBeTruthy()
  expect(screen.getByText(home.journal.description.join(' '))).toBeTruthy()
  expect(screen.getByRole('link', { name: home.journal.linkLabel }).getAttribute('href')).toBe(`/journal/${home.journal.featuredArticleSlug}`)
  expect(screen.getByRole('link', { name: 'All journal entries' }).getAttribute('href')).toBe('/journal')
  expect(screen.getByRole('heading', { name: 'A book for the train' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Notes in the margins' })).toBeTruthy()
  expect(document.querySelector('.journal-editorial-book .cover')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Read alongside/ }).getAttribute('href')).toMatch(/^\/book\/\d+$/)
})
