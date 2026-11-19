import { createServer } from 'node:http'
import next from 'next'
import { root } from './content-paths.mjs'
import { handleStudioContent, handleStudioPublish, publishStudioContent } from './studio-content.mjs'
import { handleStudioGoogleBooks } from './studio-google-books.mjs'

process.env.MARGIN_STUDIO = '1'
process.env.STATIC_EXPORT = '0'
const hostname = '127.0.0.1'
const port = 3012
const origin = 'http://' + hostname + ':' + port
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
const server = createServer()
const app = next({ dev: true, dir: root, hostname, port, httpServer: server })
const render = app.getRequestHandler()
let mutation = Promise.resolve()
let closing = false
function enqueueMutation(work) {
  const queued = mutation.then(work)
  mutation = queued.catch(error => console.error('[Studio] ' + error.message))
  return queued
}

await app.prepare()
server.on('request', (req, res) => {
  if (closing) {
    res.writeHead(503)
    return res.end('Studio is closing.')
  }
  if (req.url === basePath + '/api/studio') {
    if (req.method === 'PUT') return void enqueueMutation(() => handleStudioContent(req, res, origin))
    return void handleStudioContent(req, res, origin)
  }
  if (req.url === basePath + '/api/studio/publish') return void enqueueMutation(() => handleStudioPublish(req, res, origin))
  if (req.url?.split('?')[0] === basePath + '/api/studio/google-books') return void handleStudioGoogleBooks(req, res, origin)
  void render(req, res)
})
server.listen(port, hostname, () => console.log('Open Studio at ' + origin + basePath + '/studio'))

async function closeStudio() {
  if (closing) return
  closing = true
  server.close()
  console.log('[Studio] Publishing saved content before closing...')
  let exitCode = 0
  try {
    const result = await enqueueMutation(publishStudioContent)
    console.log('[Studio] ' + result.message)
  } catch {
    exitCode = 1
    console.error('[Studio] Could not publish on shutdown. Saved content is still available locally.')
  } finally {
    server.closeAllConnections()
    try { await app.close() } finally { process.exit(exitCode) }
  }
}
process.on('SIGINT', closeStudio)
process.on('SIGTERM', closeStudio)
