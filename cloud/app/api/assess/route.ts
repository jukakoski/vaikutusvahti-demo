import { auth } from '../../../auth'
import { requestEvidence } from '../../../../server/request-evidence'
import { fromProfile } from '../../../../src/profile'
import { stages, type Stage } from '../../../../src/case'
import { configuration } from '../../../../server/provider'
import { buildWorkflow } from '../../../../server/workflow'
export const runtime = 'nodejs'
export const maxDuration = 110
const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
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
  if (!(await auth())?.user) return json(401, { error: 'Kirjaudu demoon.' })
  const config = configuration(process.env)
  if (!config) return json(503, { error: 'AI-avustaja ei ole tällä hetkellä käytettävissä.' })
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
    const workflow = buildWorkflow(config, [], fetch, undefined, requestEvidence)
    const result = await (
      await workflow.createRun()
    ).start({ inputData: { idea, stage, useAI: true } })
    if (result.status !== 'success')
      return json(502, {
        error: 'AI-avustajan arviota ei saatu. Kokeile hetken kuluttua uudelleen.',
      })
    return json(200, { ...result.result, model: undefined, library: 'Julkinen lähdekirjasto' })
  } catch {
    return json(502, { error: 'Malliarvio epäonnistui.' })
  } finally {
    active = false
  }
}
