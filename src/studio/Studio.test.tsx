// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import catalogue from '../../.cache/content/catalog.json'
import journal from '../../.cache/content/journal.json'
import home from '../../.cache/content/home.json'
import { Studio, type Workspace } from './Studio'

const content = {
  catalog: { document: catalogue, revision: 'catalog-revision' },
  home: { document: home, revision: 'home-revision' },
  journal: { document: journal, revision: 'journal-revision' },
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(content)))
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('shows the workspace header and updates the neutral theme preference', async () => {
  const imageless = journal.articles.find(article => article.slug !== home.journal.featuredArticleSlug)!
  const articles = journal.articles.map(article => article === imageless ? { ...article, image: undefined } : article)
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({
    ...content, journal: { ...content.journal, document: { ...journal, articles } },
  }))
  render(<Studio workspace="journal" />)
  expect(screen.getByRole('link', { name: 'Maaya Studio' }).getAttribute('href')).toBe('/studio/journal')
  const header = within(screen.getByRole('navigation', { name: 'Studio workspaces' }))
  expect(header.getAllByRole('link')).toHaveLength(3)
  for (const [name, route] of [['Books', 'books'], ['Journal', 'journal'], ['Hero', 'hero']]) {
    expect(header.getByRole('link', { name }).getAttribute('href')).toBe('/studio/' + route)
  }
  expect(header.getByRole('link', { name: 'Journal' }).getAttribute('aria-current')).toBe('page')
  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(screen.getByRole('banner').closest('[data-studio-theme]')?.getAttribute('data-studio-theme')).toBe('dark')
  const library = within(await screen.findByRole('list', { name: 'Journal articles' }))
  expect(library.getAllByRole('button')).toHaveLength(journal.articles.length + 1)
  expect(library.getAllByRole('button').at(-1)?.textContent).toBe('Add article')
  const featured = journal.articles.find(article => article.slug === home.journal.featuredArticleSlug)!
  const featuredCard = library.getByRole('button', { name: 'Open ' + featured.title, description: 'Homepage feature' })
  expect(featuredCard.querySelector('[title="Homepage feature"] svg')).toBeTruthy()
  const imagelessCard = library.getByRole('button', { name: 'Open ' + imageless.title })
  expect(imagelessCard.querySelector('img')).toBeNull()
  expect(imagelessCard.querySelector('svg[aria-hidden="true"]')).toBeTruthy()
  expect(screen.queryByRole('region', { name: 'Live preview' })).toBeNull()
})

it.each<Workspace>(['books', 'journal', 'hero'])('shows only the shared loading state below the header in %s', workspace => {
  vi.mocked(fetch).mockReturnValueOnce(new Promise<Response>(() => {}))
  render(<Studio workspace={workspace} />)
  expect(screen.getByRole('navigation', { name: 'Studio workspaces' })).toBeTruthy()
  const main = screen.getByRole('main')
  expect(main.getAttribute('data-awaiting-content')).toBe('true')
  expect(within(main).getByRole('status').textContent).toBe('Loading content…')
  expect(within(main).queryByRole('heading', { level: 1 })).toBeNull()
})

it('shows a load error in place of the spinner when content cannot load', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ error: 'Content is unavailable.' }, { status: 500 }))
  render(<Studio workspace="hero" />)
  expect((await screen.findByRole('alert')).textContent).toBe('Content is unavailable.')
  expect(screen.queryByText('Loading content…')).toBeNull()
})

it('saves a different homepage article along with its title and introduction', async () => {
  const request = vi.mocked(fetch)
  const selected = journal.articles.find(article => article.slug !== home.journal.featuredArticleSlug)!
  render(<Studio workspace="journal" />)
  fireEvent.change(await screen.findByRole('combobox', { name: 'Homepage article' }), { target: { value: selected.slug } })
  request.mockResolvedValueOnce(Response.json({ revision: 'featured', snapshotUpdated: true, unpublished: 1 }))
  fireEvent.click(screen.getByRole('button', { name: 'Save featured article' }))
  await screen.findByRole('button', { name: 'Open ' + selected.title, description: 'Homepage feature' })
  const [, options] = request.mock.calls.find(([, init]) => init?.method === 'PUT')!
  const payload = JSON.parse(String(options?.body))
  expect(payload.name).toBe('home')
  expect(payload.document.journal).toEqual({
    ...home.journal, featuredArticleSlug: selected.slug, titleLine: selected.title, description: [selected.intro], emphasis: '',
  })
  expect(request.mock.calls.some(([url]) => url === '/api/studio/publish')).toBe(false)
})

it('saves separately and only publishes through the explicit button', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="journal" />)
  const article = journal.articles[0]
  fireEvent.click(await screen.findByRole('button', { name: 'Open ' + article.title }))
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Ready to publish' } })
  await within(screen.getByRole('region', { name: 'Live preview' })).findByRole('heading', { name: 'Ready to publish' })
  expect((screen.getByRole('button', { name: 'Publish' }) as HTMLButtonElement).disabled).toBe(true)
  request.mockResolvedValueOnce(Response.json({ revision: 'saved', snapshotUpdated: true, unpublished: 1 }))
  fireEvent.click(screen.getByRole('button', { name: 'Save article' }))
  await screen.findByText('1 saved change waiting to publish.')
  const save = request.mock.calls.find(([, options]) => options?.method === 'PUT')!
  expect(JSON.parse(String(save[1]?.body)).document.articles).toContainEqual(expect.objectContaining({ slug: article.slug, title: 'Ready to publish' }))
  expect(request.mock.calls.some(([url]) => url === '/api/studio/publish')).toBe(false)
  request.mockResolvedValueOnce(Response.json({ message: 'Content pushed.' }))
  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
  await screen.findByText('Content pushed.')
  expect(request).toHaveBeenLastCalledWith('/api/studio/publish', expect.objectContaining({ method: 'POST' }))
})

it('keeps unpublished saves local when leaving the page', async () => {
  const request = vi.mocked(fetch)
  request.mockResolvedValueOnce(Response.json({ ...content, unpublished: 1 }))
  render(<Studio workspace="books" />)
  await screen.findByText('1 saved change waiting to publish.')
  expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(false)
  window.dispatchEvent(new PageTransitionEvent('pagehide'))
  expect(request.mock.calls.some(([url]) => url === '/api/studio/publish')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Finish editing' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Finish editing' }))
  fireEvent.click(dialog.getByRole('button', { name: 'Close and keep saved changes' }))
  expect(await screen.findByText(/you can close this tab/i)).toBeTruthy()
  expect(request.mock.calls.some(([url]) => url === '/api/studio/publish')).toBe(false)
})

it('recovers an unsaved article edit after reopening Studio', async () => {
  const view = render(<Studio workspace="journal" />)
  const article = journal.articles[0]
  fireEvent.click(await screen.findByRole('button', { name: 'Open ' + article.title }))
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Recover this title' } })
  await within(screen.getByRole('region', { name: 'Live preview' })).findByRole('heading', { name: 'Recover this title' })
  view.unmount()
  render(<Studio workspace="journal" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Open ' + article.title }))
  expect(await screen.findByText('Draft restored from this browser.')).toBeTruthy()
  expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Recover this title')
})

it('previews article edits and a selected image in both featured formats', async () => {
  const createImageUrl = vi.fn(() => 'blob:journal-preview')
  const previousCreate = URL.createObjectURL
  const previousRevoke = URL.revokeObjectURL
  URL.createObjectURL = createImageUrl
  URL.revokeObjectURL = vi.fn()
  try {
    render(<Studio workspace="journal" />)
    const featured = journal.articles.find(article => article.slug === home.journal.featuredArticleSlug)!
    fireEvent.click(await screen.findByRole('button', { name: 'Open ' + featured.title }))
    expect(screen.queryByRole('heading', { level: 1, name: 'Journal' })).toBeNull()
    const preview = within(await screen.findByRole('region', { name: 'Live preview' }))
    expect(preview.getByRole('heading', { name: featured.title }).closest('.article-page')).toBeTruthy()
    expect(screen.queryByLabelText('Companion book')).toBeNull()
    expect(screen.queryByLabelText('Fallback artwork')).toBeNull()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'A draft article' } })
    await preview.findByRole('heading', { name: 'A draft article' })
    const image = new File(['example image data'], 'cover.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Article image'), { target: { files: [image] } })
    fireEvent.change(screen.getByLabelText('Image alt text'), { target: { value: 'Books beside a window' } })
    const photo = await preview.findByRole('img', { name: 'Books beside a window' })
    expect(photo.getAttribute('src')).toBe('blob:journal-preview')
    fireEvent.change(screen.getByLabelText('Author image'), { target: { files: [image] } })
    fireEvent.change(screen.getByLabelText('Author name'), { target: { value: 'Asha Rao' } })
    fireEvent.change(screen.getByLabelText('Author subtext'), { target: { value: 'Writer and bookseller' } })
    fireEvent.change(screen.getByLabelText('Author link'), { target: { value: 'https://example.com/asha' } })
    const byline = await preview.findByRole('link', { name: 'Asha Rao, Writer and bookseller' })
    expect(byline.getAttribute('href')).toBe('https://example.com/asha')
    expect(byline.querySelector('img')?.getAttribute('src')).toBe('blob:journal-preview')
    fireEvent.click(preview.getByRole('button', { name: 'Homepage' }))
    expect(preview.getByRole('img', { name: 'Books beside a window' })).toBeTruthy()
    expect(preview.getByRole('heading', { name: [home.journal.titleLine, home.journal.emphasis].filter(Boolean).join(' ') })).toBeTruthy()
  } finally {
    cleanup()
    URL.createObjectURL = previousCreate
    URL.revokeObjectURL = previousRevoke
  }
})

it('creates an article without a companion or artwork and guards the return to the library', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="journal" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Add article' }))
  const preview = within(screen.getByRole('region', { name: 'Live preview' }))
  expect(preview.queryByRole('img')).toBeNull()
  for (const [label, value] of [['Title', 'A studio draft'], ['Category', 'Books'], ['Read time', '3 min read'], ['Introduction', 'A short opening.'], ['Article body', 'The main article.']]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  await preview.findByRole('heading', { name: 'A studio draft' })
  fireEvent.click(screen.getByRole('button', { name: 'All articles' }))
  const dialog = screen.getByRole('dialog', { name: 'Unsaved changes' })
  request.mockResolvedValueOnce(Response.json({ revision: 'next-journal', snapshotUpdated: true }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save and continue' }))
  expect(await screen.findByRole('button', { name: 'Open A studio draft' })).toBeTruthy()
  const put = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body))
  expect(put.document.articles.at(-1)).toEqual({
    slug: 'a-studio-draft', title: 'A studio draft', category: 'Books',
    time: '3 min read', intro: 'A short opening.', paragraphs: ['The main article.'],
  })
})

it('preserves a dirty slide on cancel or failed save, and switches after a successful save', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="hero" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Open Fiction slide' }))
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

  const allSlides = screen.getByRole('button', { name: 'All slides' })
  fireEvent.click(allSlides)
  request.mockResolvedValueOnce(Response.json({ error: 'This document changed on disk.' }, { status: 409 }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save and continue' }))
  await screen.findByText('This document changed on disk.')
  expect(headline.value).toBe('My new headline')
  expect(screen.queryByRole('list', { name: 'Hero slides' })).toBeNull()

  fireEvent.click(allSlides)
  request.mockResolvedValueOnce(Response.json({ revision: 'next-home', snapshotUpdated: true }))
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save and continue' }))
  expect(await screen.findByRole('button', { name: 'Open Travel slide' })).toBeTruthy()
  const put = request.mock.calls.at(-1)?.[1]
  expect(JSON.parse(String(put?.body))).toMatchObject({
    name: 'home',
    revision: 'home-revision',
    document: { scenes: { copy: { fiction: { title: 'My new headline' } } } },
  })
})

it('discards a draft when switching slides without saving it', async () => {
  render(<Studio workspace="hero" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Open Fiction slide' }))
  const headline = await screen.findByLabelText<HTMLInputElement>('Headline')
  const original = headline.value
  fireEvent.change(headline, { target: { value: 'Discard this draft' } })
  await waitFor(() => {
    const unload = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(unload)
    expect(unload.defaultPrevented).toBe(true)
  })
  fireEvent.click(screen.getByRole('button', { name: 'All slides' }))
  fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
  fireEvent.click(screen.getByRole('button', { name: 'Open Fiction slide' }))
  expect(screen.getByLabelText<HTMLInputElement>('Headline').value).toBe(original)
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('previews slides and saves a dragged order while preserving the slides', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="hero" />)
  const library = within(await screen.findByRole('list', { name: 'Hero slides' }))
  expect(library.getByRole('button', { name: 'Open Fiction slide' }).querySelector('.scene-primary')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Edit order' }))
  const rows = library.getAllByRole('listitem')
  const originalLabels = rows.map(row => row.querySelector('.scene-category')?.textContent)
  const originalIds = (home.scenes?.featured ?? ['fiction', 'travel', 'nature', 'school-guides', 'exam-prep']).slice(0, 3)
  const dataTransfer = { setData: vi.fn() }
  fireEvent.dragStart(rows[0], { dataTransfer })
  fireEvent.drop(rows[2], { dataTransfer })
  expect(library.getAllByRole('listitem').slice(0, 3).map(row => row.querySelector('.scene-category')?.textContent)).toEqual([originalLabels[1], originalLabels[2], originalLabels[0]])
  request.mockResolvedValueOnce(Response.json({ revision: 'next-home', snapshotUpdated: true }))
  fireEvent.click(screen.getByRole('button', { name: 'Save order' }))
  await screen.findByRole('button', { name: 'Edit order' })
  const put = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body))
  expect(put.document.scenes.featured.slice(0, 3)).toEqual([originalIds[1], originalIds[2], originalIds[0]])
})

it('organizes categories and the books shown in Our Collection independently', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="books" />)
  const order = within(await screen.findByRole('list', { name: 'Category order' }))
  expect(screen.queryByText(/Other books in this category/i)).toBeNull()
  expect(order.queryByRole('button', { name: /^Move .* (up|down)$/ })).toBeNull()
  const [first, second] = catalogue.genres
  request.mockResolvedValueOnce(Response.json({ revision: 'category-order', snapshotUpdated: true }))
  const categoryRows = order.getAllByRole('listitem')
  const dataTransfer = { setData: vi.fn() }
  fireEvent.dragStart(categoryRows[1], { dataTransfer })
  fireEvent.drop(categoryRows[0], { dataTransfer })
  await waitFor(() => expect(order.getAllByRole('listitem')[0].textContent).toBe(second.label))
  expect(request.mock.calls.some(([, options]) => options?.method === 'PUT')).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Save category order' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Save category order' })).toBeNull())
  const categoryPayload = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body))
  expect(categoryPayload.document.genres.slice(0, 2)).toEqual([second, first])

  fireEvent.click(order.getByRole('button', { name: 'Fiction' }))
  const fiction = within(screen.getByRole('list', { name: 'Fiction book order' }))
  const initial = fiction.getAllByRole('listitem').map(row => row.querySelector('strong')!.textContent!)
  request.mockResolvedValueOnce(Response.json({ revision: 'book-order', snapshotUpdated: true }))
  fireEvent.keyDown(fiction.getByRole('button', { name: 'Reorder ' + initial[1] }), { key: 'ArrowUp' })
  await waitFor(() => expect(fiction.getAllByRole('listitem')[0].querySelector('strong')?.textContent).toBe(initial[1]))
  fireEvent.click(screen.getByRole('button', { name: 'Save book order' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Save book order' })).toBeNull())
  const bookPayload = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body))
  expect(bookPayload.document.collectionBookOrder.fiction).toEqual([initial[1], initial[0], ...initial.slice(2)].map(title => String(catalogue.books.find(book => book.title === title)!.id)))
  expect(bookPayload.document.books).toEqual(catalogue.books)
})

it('creates a standalone category in its own dialog', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="books" />)
  await screen.findByRole('list', { name: 'Category order' })
  const heading = screen.getByRole('heading', { level: 1, name: 'Books' })
  const modes = within(heading.parentElement!).getByRole('group', { name: 'Create catalogue content' })
  fireEvent.click(within(modes).getByRole('button', { name: 'New category' }))
  const modal = within(screen.getByRole('dialog', { name: 'New category' }))
  expect(modal.queryByLabelText('Title')).toBeNull()
  fireEvent.change(modal.getByLabelText('Category name'), { target: { value: 'Graphic novels' } })
  request.mockResolvedValueOnce(Response.json({ revision: 'new-category', snapshotUpdated: true }))
  fireEvent.click(modal.getByRole('button', { name: 'Create category' }))
  expect(await screen.findByRole('button', { name: 'Graphic novels' })).toBeTruthy()
  expect(screen.queryByRole('dialog', { name: 'New category' })).toBeNull()
})

it('creates a book with an uploaded cover when Google Books is unavailable', async () => {
  const request = vi.mocked(fetch)
  const previousCreate = URL.createObjectURL
  const previousRevoke = URL.revokeObjectURL
  URL.createObjectURL = vi.fn(() => 'blob:book-cover')
  URL.revokeObjectURL = vi.fn()
  const NativeFormData = FormData
  vi.stubGlobal('FormData', class extends NativeFormData {
    constructor(form?: HTMLFormElement) {
      super(form)
      // jsdom's native FormData does not read the test-injected input.files property.
      const input = form?.querySelector<HTMLInputElement>('input[name=bookCover]')
      const file = input?.files?.[0]
      if (file) this.set('bookCover', file)
    }
  })
  try {
    render(<Studio workspace="books" />)
    const categories = within(await screen.findByRole('list', { name: 'Category order' }))
    fireEvent.click(categories.getByRole('button', { name: 'College guides' }))
    fireEvent.click(screen.getByRole('button', { name: 'New book' }))
    const modal = within(screen.getByRole('dialog', { name: 'New book' }))
    for (const label of ['Publication year', 'Languages', 'Bookshop note', 'Cover design', 'Cover footer']) {
      expect(modal.queryByLabelText(label)).toBeNull()
    }
    expect((modal.getByLabelText('Description (optional)') as HTMLTextAreaElement).required).toBe(false)
    fireEvent.change(modal.getByLabelText('Title'), { target: { value: 'New test book' } })
    fireEvent.change(modal.getByLabelText('Author'), { target: { value: 'Test author' } })
    fireEvent.click(modal.getByText('Choose a category'))
    fireEvent.click(modal.getByRole('radio', { name: 'College guides' }))
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect((modal.getByRole('radio', { name: 'College guides' }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(modal.getByText('Find a cover on Google Books'))
    fireEvent.change(modal.getByLabelText('Title, author or ISBN'), { target: { value: '978-0141036144' } })
    request.mockResolvedValueOnce(Response.json({ error: 'Google Books search is unavailable. You can still upload a cover.' }, { status: 503 }))
    fireEvent.click(modal.getByRole('button', { name: 'Search' }))
    await modal.findByText(/Google Books search is unavailable/)
    expect(request.mock.calls.at(-1)?.[0]).toBe('/api/studio/google-books?q=isbn%3A9780141036144')
    const image = new File(['book-cover-image'], 'cover.png', { type: 'image/png' })
    fireEvent.change(modal.getByLabelText('Book cover'), { target: { files: [image] } })
    request.mockResolvedValueOnce(Response.json({ revision: 'new-book', snapshotUpdated: true }))
    fireEvent.click(modal.getByRole('button', { name: 'Create book' }))
    const put = await waitFor(() => JSON.parse(String(request.mock.calls.find(call => call[1]?.method === 'PUT')?.[1]?.body)))
    const created = put.document.books.at(-1)
    expect(created).toEqual({ id: expect.any(Number), title: 'New test book', author: 'Test author', genreId: 'school-guides' })
    expect(put.upload).toEqual([{ target: 'book-cover', bookId: String(created.id), base64: 'Ym9vay1jb3Zlci1pbWFnZQ==' }])
    expect(await screen.findByRole('button', { name: 'Edit New test book' })).toBeTruthy()
  } finally {
    URL.createObjectURL = previousCreate
    URL.revokeObjectURL = previousRevoke
  }
})

it('edits a catalogue book in place from the end of its row', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="books" />)
  const categories = within(await screen.findByRole('list', { name: 'Category order' }))
  fireEvent.click(categories.getByRole('button', { name: 'Fiction' }))
  const book = catalogue.books.find(entry => entry.genreId === 'fiction')!
  const edit = screen.getByRole('button', { name: 'Edit ' + book.title })
  expect(edit.closest('li')?.lastElementChild).toBe(edit)
  edit.focus()
  fireEvent.click(edit)
  let modal = within(screen.getByRole('dialog', { name: 'Edit book' }))
  expect((modal.getByLabelText('Title') as HTMLInputElement).value).toBe(book.title)
  expect(modal.getByText('Fiction', { selector: 'summary span' })).toBeTruthy()
  expect((modal.getByLabelText('Description (optional)') as HTMLTextAreaElement).value).toBe(book.description)
  for (const label of ['Publication year', 'Languages', 'Bookshop note', 'Cover design', 'Cover footer']) {
    expect(modal.queryByLabelText(label)).toBeNull()
  }
  fireEvent.change(modal.getByLabelText('Title'), { target: { value: 'Discarded title' } })
  fireEvent.click(modal.getByRole('button', { name: 'Cancel' }))
  const unsaved = within(screen.getByRole('dialog', { name: 'Unsaved changes' }))
  fireEvent.click(unsaved.getByRole('button', { name: 'Discard changes' }))
  expect(document.activeElement).toBe(edit)
  fireEvent.click(edit)
  modal = within(screen.getByRole('dialog', { name: 'Edit book' }))
  expect((modal.getByLabelText('Title') as HTMLInputElement).value).toBe(book.title)
  fireEvent.change(modal.getByLabelText('Title'), { target: { value: 'Revised book title' } })
  request.mockResolvedValueOnce(Response.json({ revision: 'edited', snapshotUpdated: true }))
  fireEvent.click(modal.getByRole('button', { name: 'Save changes' }))
  await screen.findByRole('button', { name: 'Edit Revised book title' })
  expect(screen.queryByRole('dialog', { name: 'Edit book' })).toBeNull()
  const put = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body))
  expect(put.document.books).toEqual(catalogue.books.map(entry => entry.id === book.id ? { ...entry, title: 'Revised book title' } : entry))
})

it('saves book details and an optional offer price', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="books" />)
  const categories = within(await screen.findByRole('list', { name: 'Category order' }))
  fireEvent.click(categories.getByRole('button', { name: 'College guides' }))
  const rows = within(screen.getByRole('list', { name: 'College guides book order' })).getAllByRole('listitem')
  const row = rows[0]
  const book = catalogue.books.find(entry => entry.title === row.querySelector('strong')?.textContent)!
  fireEvent.click(within(row).getByRole('button', { name: /^Edit / }))
  const modal = within(screen.getByRole('dialog', { name: 'Edit book' }))
  expect(modal.getByText('College guides', { selector: 'summary span' })).toBeTruthy()
  fireEvent.change(modal.getByLabelText('Description (optional)'), { target: { value: 'A course companion.' } })
  fireEvent.change(modal.getByLabelText('Author'), { target: { value: 'Updated book author' } })
  fireEvent.change(modal.getByLabelText('Price (₹)', { exact: true }), { target: { value: '600' } })
  fireEvent.change(modal.getByLabelText('Offer price (₹)'), { target: { value: '650' } })
  fireEvent.click(modal.getByRole('button', { name: 'Save changes' }))
  expect(modal.getByRole('alert').textContent).toContain('higher than the offer price')
  expect(request).toHaveBeenCalledTimes(1)
  fireEvent.change(modal.getByLabelText('Offer price (₹)'), { target: { value: '525.50' } })
  fireEvent.click(modal.getByText('College guides', { selector: 'summary span' }))
  fireEvent.click(modal.getByRole('radio', { name: 'Travel' }))
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  request.mockResolvedValueOnce(Response.json({ revision: 'offer-saved', snapshotUpdated: true }))
  fireEvent.click(modal.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit book' })).toBeNull())
  fireEvent.click(categories.getByRole('button', { name: 'Travel' }))
  await within(screen.getByRole('list', { name: 'Travel book order' })).findByText('Updated book author', { selector: 'span:not(.cover-author)' })
  const put = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body))
  expect(put.document.bookPrices[book.id]).toEqual({ amountPaise: 60000, offerPaise: 52550 })
  expect(put.document.books.find((entry: { id: number }) => entry.id === book.id)).toEqual({
    ...book, genreId: 'travel', description: 'A course companion.', author: 'Updated book author',
  })
})

it('renames a category from its title and offers Edit on book rows', async () => {
  const request = vi.mocked(fetch)
  render(<Studio workspace="books" />)
  const categoryOrder = within(await screen.findByRole('list', { name: 'Category order' }))
  fireEvent.click(categoryOrder.getByRole('button', { name: 'College guides' }))
  const pencil = screen.getByRole('button', { name: 'Rename category' })
  expect(screen.queryByLabelText('Category name')).toBeNull()
  fireEvent.click(pencil)
  fireEvent.change(screen.getByLabelText('Category name'), { target: { value: 'College guides and textbooks' } })
  request.mockResolvedValueOnce(Response.json({ revision: 'renamed', snapshotUpdated: true }))
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
  const guides = within(await screen.findByRole('list', { name: 'College guides and textbooks book order' }))
  const bookRow = guides.getAllByRole('listitem')[0]
  expect(bookRow.querySelector('img[src*="/studio-book-covers/"]')).toBeTruthy()
  const title = bookRow.querySelector('strong')!.textContent!
  expect(within(bookRow).getByRole('button', { name: 'Edit ' + title })).toBeTruthy()
  expect(within(bookRow).queryByRole('button', { name: /move.*category/i })).toBeNull()
})
