import { auth } from '../../../auth'
import { requestEvidence } from '../../../../server/request-evidence'
import { streamType } from '../../../../src/assessment-events'
import { assessmentResponse } from '../../../../server/assessment-response'
import { fromProfile, type Profile } from '../../../../src/profile'
import { stages, type Stage } from '../../../../src/case'
import { configuration } from '../../../../server/provider'
import { buildWorkflow } from '../../../../server/workflow'
export const runtime = 'nodejs'
export const maxDuration = 250
const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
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
  let idea, stage: Stage, profile: Profile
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
    profile = body.profile
  } catch {
    return json(400, { error: 'Lähetä vain lomakkeen luokittelemat signaalit.' })
  }
  if (profile.fields.every((f) => f === 'missing'))
    return json(422, { error: 'Anna vähintään yksi lähtötieto arvioitavaksi.' })
  return assessmentResponse(
    req.headers.get('accept') === streamType,
    req.signal,
    async (progress, signal) => {
      const workflow = buildWorkflow(
        config,
        [],
        fetch,
        undefined,
        (idea, stage) => requestEvidence(idea, stage, profile),
        { progress, signal, profile },
      )
      const result = await (
        await workflow.createRun()
      ).start({ inputData: { idea, stage, useAI: true } })
      if (result.status !== 'success') throw Error('Arviointi epäonnistui.')
      return { ...result.result, model: undefined, library: 'Julkinen lähdekirjasto' }
    },
  )
}
