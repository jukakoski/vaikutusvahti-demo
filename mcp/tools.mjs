import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { fields } from '../src/case.ts'
import { fromProfile, profileConcepts, signals } from '../src/profile.ts'
import { assess } from '../src/review.ts'
import { screenProfile } from '../src/screening.ts'
import { sources } from '../src/sources.ts'
import { indexedActs } from '../server/index.ts'
import { requestEvidence } from '../server/request-evidence.ts'

const evidenceFields = Object.fromEntries(
  fields.map(([key, label, type]) => [
    key,
    (type === 'boolean' ? z.boolean() : z.enum(['described', 'uncertain']))
      .optional()
      .describe(label),
  ]),
)
const input = z.strictObject({
  fields: z
    .strictObject(evidenceFields)
    .describe('Kirjaa vain näytöstä tunnetut kentät. Todettu Ei on false. Jätä tuntematon pois.'),
  signals: z
    .array(z.enum(Object.keys(signals({}))))
    .max(Object.keys(signals({})).length)
    .optional()
    .describe(
      'Todenna signaalit projektissa ennen valintaa. healthData tarkoittaa käsiteltävää terveystietoa.',
    ),
  concepts: z
    .array(z.enum(profileConcepts))
    .max(profileConcepts.length)
    .optional()
    .describe(
      'childSubjects = lapsia rekisteröityinä, supportSubjects = rekisteröidyillä on kuvattu tuen tarve. largeScope edellyttää näyttöä laajuudesta.',
    ),
})
function toProfile({ fields: states, signals: observed = [], concepts = [] }) {
  const flags = signals({})
  for (const key of observed) flags[key] = true
  return {
    sample: -1,
    fields: fields.map(([key]) => {
      const value = states[key]
      if (typeof value === 'boolean') return value ? 'yes' : 'no'
      return value ?? 'missing'
    }),
    signals: flags,
    concepts: [...new Set(concepts)],
  }
}
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
}
function result(data) {
  return { structuredContent: data, content: [{ type: 'text', text: JSON.stringify(data) }] }
}
function unavailable() {
  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: 'Julkista lähdehakua ei voitu varmistaa. Jätä päätelmä avoimeksi ja yritä hakua uudelleen.',
      },
    ],
  }
}
async function lookup(query) {
  const url = new URL('/lookup', process.env.VV_RAG_URL || 'http://127.0.0.1:8080')
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(query),
    signal: AbortSignal.timeout(5000),
    redirect: 'error',
  })
  if (!res.ok) throw Error('Lähdehaku epäonnistui.')
  const hits = await res.json()
  if (
    !Array.isArray(hits) ||
    hits.some(
      (h) =>
        h.kind !== 'law' ||
        (query.topic && h.topic !== query.topic) ||
        !h.section ||
        !h.url?.startsWith('https://'),
    )
  )
    throw Error('Lakikohta puuttuu indeksistä.')
  return hits
}
const phases = [
  ['dpia_intake', 'intake', 'Tarkista lähtötietojen puutteet ja ristiriidat.'],
  [
    'dpia_screen',
    'screen',
    'Seulo DPIA-tarve. Palauta alustava tulos, perustelut ja avoimet kysymykset.',
  ],
  ['dpia_risks', 'risk', 'Luonnostele henkilöriskit, vastuuroolit, suojatoimet ja niiden testit.'],
]
export function createTools() {
  const server = new McpServer({ name: 'vaikutusvahti', version: '1.0.0' })
  for (const [name, stage, description] of phases) {
    server.registerTool(
      name,
      {
        description:
          description + ' Syötä ainoastaan luokituksia. Kirjaa projektiviitteet asiakkaassa.',
        inputSchema: input,
        annotations,
      },
      async (args) => {
        const profile = toProfile(args),
          idea = fromProfile(profile)
        const findings = assess(idea, stage, profile)
        try {
          const citations = await requestEvidence(idea, stage, profile)
          return result({
            stage,
            fieldStates: Object.fromEntries(fields.map(([key], i) => [key, profile.fields[i]])),
            findings: findings.map((f) => ({ ...f, legalSource: sources[f.source] })),
            citations,
            ...(stage === 'screen' ? { screening: screenProfile(profile) } : {}),
            decision: 'Alustava luonnos. Rekisterinpitäjä ratkaisee jatkotoimet.',
          })
        } catch {
          return unavailable()
        }
      },
    )
  }
  server.registerTool(
    'law_lookup',
    {
      description:
        'Hae julkisesta indeksistä lakiaiheen täsmälliset artiklat tai pykälät, otteet ja linkit. Esim. dpia = DPIA-kynnys, transparency = ymmärrettävä informointi.',
      inputSchema: z
        .strictObject({
          topic: z
            .enum(Object.keys(sources))
            .optional()
            .describe('Hae aiheella tai anna act ja section yhdessä.'),
          act: z
            .enum(Object.keys(indexedActs))
            .optional()
            .describe('gdpr, ai-act tai suomalainen säädös muodossa vuosi/numero.'),
          section: z
            .string()
            .regex(/^[1-9]\d{0,2}[a-z]?$/)
            .optional()
            .describe('Artiklan tai pykälän numero, esimerkiksi 28 tai 53e.'),
        })
        .refine(
          (q) =>
            q.topic ? q.act === undefined && q.section === undefined : !!q.act && !!q.section,
          'Anna aihe tai säädös ja kohta.',
        ),
      annotations,
    },
    async (query) => {
      try {
        const citations = await lookup(query)
        return result({
          ...query,
          found: citations.length > 0,
          citations,
          ...(citations.length
            ? {}
            : { note: 'Kohdalle ei löytynyt osumaa käytössä olevasta indeksistä.' }),
        })
      } catch {
        return unavailable()
      }
    },
  )
  return server
}
