import { assessmentResponse } from './assessment-response.ts'
import { streamType } from '../src/assessment-events.ts'
import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { resolve, relative, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseIdea, stages, limit, supplied, type Stage } from '../src/case.ts'
import { buildWorkflow } from './workflow.ts'
import { configuration } from './provider.ts'
import { loadIndex, loadLibrary } from './load-local.ts'

const port = Number(process.env.VV_PORT || 4181)
const hosts = new Set(['127.0.0.1:' + port, 'localhost:' + port])
const root = fileURLToPath(new URL('../dist-local/', import.meta.url))
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}
const assets = new Map<string, string>()
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (entry.isFile()) {
    const path = resolve(entry.parentPath, entry.name)
    assets.set('/' + relative(root, path).split('\\').join('/'), path)
  }
}
const [pages, index] = await Promise.all([loadLibrary(process.env), loadIndex()])
const getConfig = async () => {
  const env = { ...process.env }
  if (!env.OPENROUTER_API_KEY && !env.VV_API_KEY && env.VV_PROVIDER !== 'off') {
    try {
      env.OPENROUTER_API_KEY = (
        await readFile(new URL('../.env.openrouter', import.meta.url), 'utf8')
      ).trim()
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
    }
  }
  return configuration(env)
}
const server = createServer(async (req, res) => {
  const reply = (status: number, data: object) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(data))
  }
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (!hosts.has(req.headers.host || '')) return reply(403, { error: 'Avaa paikallinen osoite.' })
  try {
    const path = (req.url ?? '').split('?')[0]
    if (req.method === 'GET' && path === '/api/status') {
      const config = await getConfig()
      return reply(200, {
        configured: Boolean(config),
        indexed: index.documents.length,
        library: pages.length > 0,
      })
    }
    if (req.method === 'GET' && (path === '/api/liite/1' || path === '/api/liite/4')) {
      const pdf = path.endsWith('/1') ? process.env.VV_LEGAL_PDF : process.env.VV_ETHICS_PDF
      if (!pdf) return reply(404, { error: 'Liite ei ole käytettävissä.' })
      const bytes = await readFile(pdf)
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline',
        'Cross-Origin-Resource-Policy': 'same-origin',
      })
      res.end(bytes)
      return
    }
    if (req.method === 'GET') {
      const asset = assets.get(path === '/' ? '/index.html' : path)
      if (!asset) return reply(404, { error: 'Sivua ei löydy.' })
      res.writeHead(200, {
        'Content-Type': (types[extname(asset)] || 'application/octet-stream') + '; charset=utf-8',
      })
      res.end(await readFile(asset))
      return
    }
    if (path !== '/api/assess' || req.method !== 'POST')
      return reply(404, { error: 'Tuntematon toiminto.' })
    if (
      req.headers.origin !== 'http://' + req.headers.host ||
      req.headers['content-type'] !== 'application/json'
    )
      return reply(403, { error: 'Käytä paikallista sovellusta.' })
    let size = 0
    const chunks: Buffer[] = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > limit) return reply(413, { error: 'Tapaus on liian suuri.' })
      chunks.push(chunk)
    }
    let idea, stage: Stage, useAI: boolean
    try {
      const data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if (
        !Object.hasOwn(stages, data.stage) ||
        typeof data.useAI !== 'boolean' ||
        Object.keys(data).some((k) => !['stage', 'idea', 'useAI'].includes(k))
      )
        throw Error()
      idea =
        Object.keys(data.idea).length === 0 &&
        !Array.isArray(data.idea) &&
        typeof data.idea === 'object'
          ? {}
          : parseIdea(data.idea)
      stage = data.stage
      useAI = data.useAI
    } catch {
      return reply(400, { error: 'Tarkista tapauksen kentät ja vaihe.' })
    }
    const config = await getConfig()
    if (useAI && !config)
      return reply(503, { error: 'Palvelinavain puuttuu. Voit ajaa erillisen sääntöarvion.' })
    if (useAI && !Object.values(idea).some(supplied))
      return reply(422, { error: 'Anna vähintään yksi lähtötieto arvioitavaksi.' })
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    const response = await assessmentResponse(
      req.headers.accept === streamType,
      abort.signal,
      async (progress, signal) => {
        const workflow = buildWorkflow(config, pages, fetch, index, undefined, { progress, signal })
        const result = await (
          await workflow.createRun()
        ).start({ inputData: { idea, stage, useAI } })
        if (result.status !== 'success') throw Error('Arviointi epäonnistui.')
        return { ...result.result, model: undefined }
      },
    )
    if (!res.destroyed) {
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.flushHeaders()
      const reader = response.body!.getReader()
      try {
        while (!res.destroyed) {
          const { done, value } = await reader.read()
          if (done) break
          res.write(value)
        }
      } finally {
        await reader.cancel()
        res.end()
      }
    }
  } catch {
    if (!res.headersSent)
      reply(503, { error: 'Paikallinen palvelu ei pystynyt suorittamaan pyyntöä.' })
    else res.end()
  }
})
server.requestTimeout = 15000
server.headersTimeout = 10000
server.listen(port, '127.0.0.1', () => console.log('Vaikutusvahti: http://127.0.0.1:' + port))
