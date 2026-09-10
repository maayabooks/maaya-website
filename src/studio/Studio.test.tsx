// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import catalogue from '../../.cache/content/catalog.json'
import journal from '../../.cache/content/journal.json'
import home from '../../.cache/content/home.json'
import { Studio } from './Studio'

const content = {
  catalog: { document: catalogue, revision: 'catalog-revision' },
  home: { document: home, revision: 'home-revision' },
  journal: { document: journal, revision: 'journal-revision' },
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(content)))
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('shows the workspace header and updates the neutral theme preference', async () => {
  render(<Studio workspace="journal" />)
  const header = within(screen.getByRole('navigation', { name: 'Studio workspaces' }))
  expect(header.getAllByRole('link')).toHaveLength(3)
  for (const [name, route] of [['Books', 'books'], ['Journal', 'journal'], ['Hero', 'hero']]) {
    expect(header.getByRole('link', { name }).getAttribute('href')).toBe('/studio/' + route)
  }
  expect(header.getByRole('link', { name: 'Journal' }).getAttribute('aria-current')).toBe('page')
  fireEvent.change(screen.getByLabelText('Theme'), { target: { value: 'dark' } })
  expect(screen.getByRole('banner').closest('[data-studio-theme]')?.getAttribute('data-studio-theme')).toBe('dark')
  await screen.findByRole('heading', { name: 'Live preview' })
})

it('previews article edits and a selected image in both featured formats', async () => {
  const createImageUrl = vi.fn(() => 'blob:journal-preview')
  const previousCreate = URL.createObjectURL
  const previousRevoke = URL.revokeObjectURL
  URL.createObjectURL = createImageUrl
  URL.revokeObjectURL = vi.fn()
  try {
    render(<Studio workspace="journal" />)
    const preview = within(await screen.findByRole('region', { name: 'Live preview' }))
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'A draft article' } })
    await preview.findByRole('heading', { name: 'A draft article' })
    const image = new File(['example image data'], 'cover.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Article image'), { target: { files: [image] } })
    fireEvent.change(screen.getByLabelText('Image alt text'), { target: { value: 'Books beside a window' } })
    const photo = await preview.findByRole('img', { name: 'Books beside a window' })
    expect(photo.getAttribute('src')).toBe('blob:journal-preview')
    fireEvent.click(preview.getByRole('button', { name: 'Homepage' }))
    expect(preview.getByRole('img', { name: 'Books beside a window' })).toBeTruthy()
    expect(preview.getByRole('heading', { name: [home.journal.titleLine, home.journal.emphasis].filter(Boolean).join(' ') })).toBeTruthy()
  } finally {
    cleanup()
    URL.createObjectURL = previousCreate
    URL.revokeObjectURL = previousRevoke
  }
})

it('preserves a dirty slide on cancel or failed save, and switches after a successful save', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="hero" />)
  const headline = await screen.findByLabelText<HTMLInputElement>('Headline')
  fireEvent.change(headline, { target: { value: 'My new headline' } })
  await waitFor(() => {
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
  })
  fireEvent.click(screen.getByRole('link', { name: 'Journal' }))
  const dialog = screen.getByRole('dialog', { name: 'Unsaved changes' })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
  expect(headline.value).toBe('My new headline')

  const travel = screen.getByRole('button', { name: 'Travel' })
  fireEvent.click(travel)
  request.mockResolvedValueOnce(Response.json({ error: 'This document changed on disk.' }, { status: 409 }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save and continue' }))
  await screen.findByText('This document changed on disk.')
  expect(headline.value).toBe('My new headline')
  expect(travel.getAttribute('aria-pressed')).toBe('false')

  fireEvent.click(travel)
  request.mockResolvedValueOnce(Response.json({ revision: 'next-home', snapshotUpdated: true }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save and continue' }))
  await waitFor(() => expect(travel.getAttribute('aria-pressed')).toBe('true'))
  const put = request.mock.calls.at(-1)?.[1]
  expect(JSON.parse(String(put?.body))).toMatchObject({
    name: 'home',
    revision: 'home-revision',
    document: { scenes: { copy: { fiction: { title: 'My new headline' } } } },
  })
})

it('discards a draft when switching slides without saving it', async () => {
  render(<Studio workspace="hero" />)
  const headline = await screen.findByLabelText<HTMLInputElement>('Headline')
  const original = headline.value
  fireEvent.change(headline, { target: { value: 'Discard this draft' } })
  await waitFor(() => {
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
  })
  fireEvent.click(screen.getByRole('button', { name: 'Travel' }))
  fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
  fireEvent.click(screen.getByRole('button', { name: 'Fiction' }))
  expect(screen.getByLabelText<HTMLInputElement>('Headline').value).toBe(original)
  expect(fetch).toHaveBeenCalledTimes(1)
})
