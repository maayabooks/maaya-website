import { bestCover, coverCandidates } from './sync-book-covers.mjs'

export async function handleStudioGoogleBooks(req, res, origin) {
  const respond = (status, body) => {
    res.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  }
  if (req.headers.host !== new URL(origin).host || req.headers['sec-fetch-site'] === 'cross-site') {
    return respond(404, { error: 'Open Studio on the local address.' })
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return respond(405, { error: 'Method unavailable.' })
  }
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY?.trim()
  if (!apiKey) return respond(503, { error: 'Google Books search is unavailable. Upload a cover or add GOOGLE_BOOKS_API_KEY to the Studio .env file and restart Studio.' })
  const params = new URL(req.url, origin).searchParams
  const query = params.get('q')?.trim()
  const volumeId = params.get('volume')
  if (volumeId !== null ? !/^[a-zA-Z0-9_-]{1,64}$/.test(volumeId) : !query || query.length > 200) {
    return respond(400, { error: 'Enter a title, author or ISBN to search.' })
  }
  const deadline = AbortSignal.timeout(12000)
  const fetchWithDeadline = (url, options) => fetch(url, { ...options, signal: deadline })
  try {
    if (volumeId) {
      const { bytes, extension } = await bestCover({ id: volumeId, volumeInfo: {} }, apiKey, fetchWithDeadline, undefined, 2 * 1024 * 1024)
      return respond(200, { base64: bytes.toString('base64'), extension })
    }
    const url = new URL('https://www.googleapis.com/books/v1/volumes')
    url.search = new URLSearchParams({ q: query, maxResults: '8', printType: 'books', key: apiKey }).toString()
    const upstream = await fetchWithDeadline(url, { redirect: 'error' })
    if (!upstream.ok) throw new Error('Search failed')
    const result = await upstream.json()
    const books = (result.items ?? []).flatMap(({ id, volumeInfo: info }) => {
      const [cover] = coverCandidates(info?.imageLinks)
      if (!cover || !id || !info?.title) return []
      return [{ id, title: info.title, author: info.authors?.join(', ') ?? '', thumbnail: cover.url }]
    })
    return respond(200, { books })
  } catch {
    return respond(502, { error: volumeId
      ? 'This Google Books cover couldn’t be imported. Choose another result or upload your own.'
      : 'Google Books search is unavailable right now. You can still upload your own cover.' })
  }
}
