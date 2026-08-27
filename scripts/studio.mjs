import { createServer } from 'node:http'
import next from 'next'
import { root } from './content-paths.mjs'
import { handleStudioContent } from './studio-content.mjs'

process.env.MARGIN_STUDIO = '1'
process.env.STATIC_EXPORT = '0'
const hostname = '127.0.0.1'
const port = 3012
const origin = 'http://' + hostname + ':' + port
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
const server = createServer()
const app = next({ dev: true, dir: root, hostname, port, httpServer: server })
const render = app.getRequestHandler()
await app.prepare()
server.on('request', (req, res) => {
  if (req.url === basePath + '/api/studio') return void handleStudioContent(req, res, origin)
  void render(req, res)
})
server.listen(port, hostname, () => console.log('Open Studio at ' + origin + basePath + '/studio'))
