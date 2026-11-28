import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { configuration, makePrioritizer } from './provider.ts'

const port = Number(process.env.VV_PORT || '4181')
const hosts = new Set(['localhost:' + port, '127.0.0.1:' + port])
const config = configuration(process.env)
const prioritize = config && makePrioritizer(config)
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
])
let active = false
const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Frame-Options', 'DENY')
  const reply = (code: number, data: object) => {
    res.writeHead(code, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(data))
  }
  if (!hosts.has(req.headers.host || '')) return reply(403, { error: 'Osoite hylättiin.' })
  if (req.method === 'GET' && req.url === '/api/status')
    return reply(200, { configured: Boolean(prioritize) })
  const asset = req.method === 'GET' && assets.get(req.url || '')
  if (asset) {
    try {
      const bytes = await readFile(new URL('../dist/' + asset[0], import.meta.url))
      res.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' })
      res.end(bytes)
    } catch {
      reply(503, { error: 'Suorita npm run build.' })
    }
    return
  }
  if (req.method !== 'POST' || req.url !== '/api/prioritize')
    return reply(404, { error: 'Tuntematon pyyntö.' })
  if (
    req.headers.origin !== 'http://' + req.headers.host ||
    req.headers['content-type'] !== 'application/json'
  )
    return reply(403, { error: 'Kutsu sovelluksesta.' })
  if (!prioritize) return reply(503, { error: 'Mallia ei ole määritetty.' })
  if (active) return reply(429, { error: 'Aiempi pyyntö on kesken.' })
  let input
  try {
    let body = ''
    for await (const chunk of req) {
      if (body.length + chunk.length > 80) return reply(413, { error: 'Liian suuri pyyntö.' })
      body += chunk
    }
    input = JSON.parse(body)
    if (!input || Object.keys(input).length !== 1 || !['open', 'documented'].includes(input.caseId))
      throw new Error()
  } catch {
    return reply(400, { error: 'Valitse synteettinen tapaus.' })
  }
  if (active) return reply(429, { error: 'Aiempi pyyntö on kesken.' })
  active = true
  try {
    reply(200, { ids: await prioritize(input.caseId) })
  } catch {
    reply(502, { error: 'Ehdotusta ei saatu tai sen rakenne hylättiin.' })
  } finally {
    active = false
  }
})
server.requestTimeout = 15000
server.headersTimeout = 10000
server.listen(port, '127.0.0.1', () => console.log('Vaikutusvahti: http://127.0.0.1:' + port))
