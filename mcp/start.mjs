import { createHash, timingSafeEqual } from 'node:crypto'
import express from 'express'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createTools } from './tools.mjs'

const expected = process.env.VV_MCP_TOKEN_SHA256 || ''
const app = express()
app.disable('x-powered-by')
app.get('/healthz', (_req, res) =>
  res.json({ ok: true, configured: /^[a-f0-9]{64}$/.test(expected) }),
)
app.all('/mcp', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  // The packaged MCP connection is a native client. No browser cross-origin access is needed.
  if (req.headers.origin) return res.sendStatus(403)
  if (!/^[a-f0-9]{64}$/.test(expected)) return res.sendStatus(503)
  const token = /^Bearer ([A-Za-z0-9_-]{32,128})$/i.exec(req.headers.authorization || '')?.[1]
  if (
    !token ||
    !timingSafeEqual(createHash('sha256').update(token).digest(), Buffer.from(expected, 'hex'))
  ) {
    return res.set('WWW-Authenticate', 'Bearer realm="vaikutusvahti-mcp"').sendStatus(401)
  }
  if (req.method !== 'POST') return res.set('Allow', 'POST').sendStatus(405)
  if (!req.is('application/json')) return res.sendStatus(415)
  next()
})
app.post('/mcp', express.json({ limit: '16kb', inflate: false }), async (req, res) => {
  const server = createTools()
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })
  res.on('close', () => {
    void server.close().catch(() => {})
  })
  try {
    await server.connect(transport)
    await transport.handleRequest(req, res, req.body)
  } catch {
    if (!res.headersSent)
      res
        .status(500)
        .json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Työkalu ei vastannut.' },
          id: null,
        })
  }
})
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error)
  res
    .status(error.status === 413 ? 413 : error.status === 415 ? 415 : 400)
    .json({ error: 'Virheellinen MCP-pyyntö.' })
})
const http = app.listen(
  Number(process.env.VV_MCP_PORT || 8081),
  process.env.VV_MCP_HOST || '127.0.0.1',
)
http.once('listening', () => process.send?.({ address: http.address() }))
http.requestTimeout = 15000
