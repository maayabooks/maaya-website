import { createHash } from 'node:crypto'
import { configuration, publishContent, readBundle, saveContentDocument, unpublishedContentCount } from './content-repo.mjs'

function publishStudioContent() {
  return publishContent(configuration(), { commitChanges: false })
}

export async function handleStudioPublish(req, res, origin) {
  const respond = (status, body) => {
    res.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  }
  if (req.headers.host !== new URL(origin).host) return respond(404, { error: 'Studio is available on the local address.' })
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return respond(405, { error: 'Method unavailable.' })
  }
  if (req.headers.origin !== origin || req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return respond(403, { error: 'Open Studio on the local address before publishing.' })
  }
  req.resume()
  try {
    const result = await publishStudioContent()
    console.log('[Studio] ' + result.message)
    return respond(200, result)
  } catch (error) {
    console.error('[Studio] Publish failed: ' + error.message)
    return respond(409, { error: error.message })
  }
}

export async function readStudioContent() {
  const config = configuration()
  const files = await readBundle(config.checkout)
  const documents = Object.fromEntries(['catalog', 'home', 'journal'].map(name => {
    const bytes = files.get('content/' + name + '.json')
    return [name, { document: JSON.parse(bytes), revision: createHash('sha256').update(bytes).digest('hex') }]
  }))
  return { ...documents, unpublished: await unpublishedContentCount(config) }
}

export async function handleStudioContent(req, res, origin) {
  const respond = (status, body) => {
    res.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  }
  if (req.headers.host !== new URL(origin).host) return respond(404, { error: 'Studio is available on the local address.' })
  if (req.method !== 'GET' && req.method !== 'PUT') {
    res.setHeader('Allow', 'GET, PUT')
    return respond(405, { error: 'Method unavailable.' })
  }
  if (req.method === 'PUT' && (req.headers.origin !== origin || req.headers['content-type']?.split(';')[0] !== 'application/json')) {
    return respond(403, { error: 'Open Studio on the local address before saving.' })
  }
  try {
    if (req.method === 'GET') return respond(200, await readStudioContent())
    const chunks = []
    let size = 0
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      size += chunk.length
      if (size > 7 * 1024 * 1024) {
        req.resume()
        return respond(413, { error: 'Document exceeds the 7 MB request limit.' })
      }
      chunks.push(chunk)
    }
    const { name, document, revision, upload } = JSON.parse(Buffer.concat(chunks))
    if (!['catalog', 'home', 'journal'].includes(name) || typeof revision !== 'string' || !document) {
      return respond(400, { error: 'Choose a document and reload its current revision before saving.' })
    }
    const saved = await saveContentDocument(name, document, revision, undefined, upload)
    if (!saved) return respond(409, { error: 'This document changed on disk. Copy any unsaved edits before reloading Studio.' })
    return respond(200, saved)
  } catch (error) {
    return respond(400, { error: error.message })
  }
}
