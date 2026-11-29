import { timingSafeEqual, createHash } from 'node:crypto'
import { fromProfile } from '../../../../src/profile'
import { stages, type Stage } from '../../../../src/case'
import { configuration } from '../../../../server/provider'
import { buildWorkflow } from '../../../../server/workflow'
import type { Index } from '../../../../server/index'
import index from '../../../../server/public-law.json'
export const runtime = 'nodejs'
export const maxDuration = 110
const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const digest = (v: string) => createHash('sha256').update(v).digest()
let active = false
export async function POST(req: Request) {
  let origin: URL
  try {
    origin = new URL(req.headers.get('origin') ?? '')
  } catch {
    return json(403, { error: 'Avaa demon oma sivu.' })
  }
  const sameOrigin = process.env.VV_PUBLIC_ORIGIN
    ? origin.origin === process.env.VV_PUBLIC_ORIGIN
    : origin.host === req.headers.get('host')
  const secureOrigin =
    origin.protocol === 'https:' ||
    (origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname))
  if (!sameOrigin || !secureOrigin || req.headers.get('content-type') !== 'application/json')
    return json(403, { error: 'Avaa toiminto demon omalta sivulta.' })
  const access = process.env.VV_DEMO_ACCESS
  if (!access || !timingSafeEqual(digest(access), digest(req.headers.get('x-demo-access') ?? '')))
    return json(403, { error: 'Anna demon käyttökoodi AI-arviota varten.' })
  const config = configuration(process.env)
  if (!config) return json(503, { error: 'Mallipalvelun avain puuttuu palvelimelta.' })
  if (active) return json(429, { error: 'Arvio on kesken. Yritä hetken kuluttua.' })
  let idea, stage: Stage
  try {
    const reader = req.body?.getReader()
    if (!reader) throw Error()
    const chunks: Uint8Array[] = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 4096) {
        await reader.cancel()
        return json(413, { error: 'Liian suuri arviointipyyntö.' })
      }
      chunks.push(value)
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (
      Object.keys(body).sort().join() !== 'profile,stage' ||
      typeof body.stage !== 'string' ||
      !Object.hasOwn(stages, body.stage)
    )
      throw Error()
    stage = body.stage
    idea = fromProfile(body.profile)
  } catch {
    return json(400, { error: 'Lähetä vain lomakkeen luokittelemat signaalit.' })
  }
  if (!idea.purpose) return json(422, { error: 'Kirjaa idean käyttötarkoitus.' })
  if (active) return json(429, { error: 'Arvio on kesken.' })
  active = true
  try {
    const workflow = buildWorkflow(config, [], fetch, index as Index)
    const result = await (
      await workflow.createRun()
    ).start({ inputData: { idea, stage, useAI: true } })
    if (result.status !== 'success')
      return json(502, {
        error: 'Lukitun mallireitin vastausta ei saatu tai sen rakenne hylättiin.',
      })
    return json(200, { ...result.result, library: 'Julkisten lakikohtien indeksi' })
  } catch {
    return json(502, { error: 'Malliarvio epäonnistui.' })
  } finally {
    active = false
  }
}
