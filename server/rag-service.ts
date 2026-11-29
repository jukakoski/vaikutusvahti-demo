import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fromProfile } from '../src/profile.ts'
import { stages, type Stage } from '../src/case.ts'
import { assess } from '../src/review.ts'
import { sources, type SourceId } from '../src/sources.ts'
import { indexedActs, lookupProvision, searchIndex, type Index } from './index.ts'
const directory = process.env.VV_RAG_INDEX_DIR
async function loadIndex(): Promise<Index> {
  const bundled = new URL('./public-law.json', import.meta.url)
  if (!directory) return JSON.parse(await readFile(bundled, 'utf8'))
  try {
    const index: Index = JSON.parse(await readFile(directory + '/index.json', 'utf8'))
    if (
      !index.documents.length ||
      index.failures.length ||
      index.documents.some(
        (d) => !['law', 'guidance'].includes(d.kind) || !d.url.startsWith('https://'),
      )
    ) {
      throw Error('Julkinen lähdeindeksi on virheellinen.')
    }
    return index
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return JSON.parse(await readFile(bundled, 'utf8'))
  }
}
const index = await loadIndex()
const server = createServer(async (req, res) => {
  const reply = (status: number, data: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
  }
  if (req.method === 'GET' && req.url === '/healthz')
    return reply(200, { documents: index.documents.length })
  if (
    req.method !== 'POST' ||
    (req.url !== '/search' && req.url !== '/lookup') ||
    req.headers['content-type'] !== 'application/json'
  )
    return reply(404, { error: 'Tuntematon lähdehaku.' })
  try {
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > 4096) return reply(413, { error: 'Hakupyyntö on liian suuri.' })
      chunks.push(chunk)
    }
    const query = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (req.url === '/lookup') {
      if (
        query &&
        Object.keys(query).sort().join() === 'act,section' &&
        typeof query.act === 'string' &&
        Object.hasOwn(indexedActs, query.act) &&
        typeof query.section === 'string' &&
        /^[1-9]\d{0,2}[a-z]?$/.test(query.section)
      ) {
        return reply(200, lookupProvision(index, query.act, query.section))
      }
      if (
        !query ||
        Object.keys(query).join() !== 'topic' ||
        typeof query.topic !== 'string' ||
        !Object.hasOwn(sources, query.topic)
      )
        return reply(400, { error: 'Tuntematon lakiaihe.' })
      const source = query.topic as SourceId
      const hits = searchIndex(index, {}, 'screen', [{ source, title: sources[source].text }])
      return reply(
        200,
        hits.filter((h) => h.kind === 'law' && h.topic === source),
      )
    }
    if (
      Object.keys(query).sort().join() !== 'profile,stage' ||
      typeof query.stage !== 'string' ||
      !Object.hasOwn(stages, query.stage)
    )
      return reply(400, { error: 'Tuntematon hakuvaihe.' })
    const idea = fromProfile(query.profile),
      stage = query.stage as Stage
    const hits = searchIndex(index, idea, stage, assess(idea, stage, query.profile))
    reply(
      200,
      hits.map((h) => (h.kind === 'guidance' ? { ...h, excerpt: '' } : h)),
    )
  } catch {
    return reply(400, { error: 'Tarkista hakuprofiili.' })
  }
})
server.once('listening', () => process.send?.({ address: server.address() }))
server.requestTimeout = 10000
server.listen(Number(process.env.VV_RAG_PORT || 8080), process.env.VV_RAG_HOST || '127.0.0.1')
