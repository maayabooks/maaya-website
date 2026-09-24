// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { FeaturedJournal } from './FeaturedJournal'
import { JournalIndex } from './JournalIndex'
import { home, pages } from '../content'
import { articles } from '../editorial'

afterEach(cleanup)

it('shows the featured article and journal index immediately', () => {
  render(<FeaturedJournal />)
  expect(screen.getByRole('heading', { level: 2, name: 'Our Journal' })).toBeTruthy()
  expect(screen.getByText(pages.journal.label)).toBeTruthy()
  expect(screen.queryByText(home.journal.sectionIntro)).toBeNull()
  expect(screen.getByRole('heading', { name: home.journal.titleLine })).toBeTruthy()
  expect(screen.getByText(home.journal.description.join(' '))).toBeTruthy()
  expect(screen.getByRole('link', { name: home.journal.linkLabel }).getAttribute('href')).toBe(`/journal/${home.journal.featuredArticleSlug}`)
  expect(screen.getByRole('link', { name: 'All journal entries' }).getAttribute('href')).toBe('/journal')
  const sideArticles = articles.filter(article => article.slug !== home.journal.featuredArticleSlug).slice(0, 2)
  for (const article of sideArticles) {
    expect(screen.getByRole('link', { name: article.title }).getAttribute('href')).toBe(`/journal/${article.slug}`)
  }
  expect(document.querySelectorAll('#shop-journal article')).toHaveLength(3)
  expect(document.querySelector('.journal-teasers img')).toBeNull()
  expect(document.querySelector('.journal-editorial img.story-photo')).toBeTruthy()
  expect(document.querySelector('.journal-editorial-book .cover')).toBeTruthy()
  expect(screen.getByRole('link', { name: /Read alongside/ }).getAttribute('href')).toMatch(/^\/book\/\d+$/)
})

it('shares the homepage lead and places later articles in a separate grid', () => {
  const extra = { ...articles[0], slug: 'a-later-entry', title: 'A later entry', image: { path: 'journal-images/portrait.webp', alt: 'A portrait photograph' } }
  const leadArticle = articles.find(article => article.slug === home.journal.featuredArticleSlug)!
  const sideArticles = articles.filter(article => article !== leadArticle).slice(0, 2)
  const view = render(<JournalIndex entries={[leadArticle, ...sideArticles, extra]} />)
  const lead = within(document.querySelector<HTMLElement>('.journal-editorial')!)
  expect(lead.getByRole('link', { name: home.journal.linkLabel }).getAttribute('href')).toBe(`/journal/${home.journal.featuredArticleSlug}`)
  const side = within(document.querySelector<HTMLElement>('.journal-teasers')!)
  expect(side.getAllByRole('article')).toHaveLength(2)
  expect(side.queryByRole('img')).toBeNull()
  const more = within(screen.getByRole('region', { name: 'More from the journal' }))
  expect(more.getByRole('link').getAttribute('href')).toBe('/journal/a-later-entry')
  expect(more.getByRole('img', { name: 'A portrait photograph' }).className).toBe('journal-card-photo')
  view.rerender(<JournalIndex entries={[leadArticle, ...sideArticles, extra]} preview />)
  expect(screen.queryByRole('link', { name: 'A later entry' })).toBeNull()
})
