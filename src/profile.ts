// Only the finite values produced here may cross the hosted application's boundary.
import { fields, supplied, type Idea } from './case.ts'
import { examples } from './examples.ts'
import { signals } from './review.ts'
const concepts = {
  summary: ['Tiivistelmän luonnostelu', /tiivist|yhteenve|luonnost|kirjaami/i],
  schedule: ['Vuorojen tai varausten ehdottaminen', /vuoro|varau|aikataulu|paikkavaihto/i],
  answer: ['Kysymyksiin vastaaminen', /kysy|kysymyk|neuvon|vastaus|chatbot/i],
  rank: ['Pisteytys tai järjestäminen', /pisteyt|järjestyk|profiloi|luokit/i],
  decision: ['Yksilöön vaikuttava ratkaisu', /hylk|hylät|päätök|avustus|ratkaisu/i],
  surveillance: ['Henkilöiden seuranta', /seuran|valvon|kamer|tarkkai/i],
  health: ['Sosiaali- tai terveyspalvelu', /potila|kotiho|tervey|hoitaja|lääkär/i],
  worker: ['Työelämän henkilötiedot', /työntekij|henkilöstö|työpaik|työvuoro/i],
  children: ['Lapsia tai oppilaita', /koululai|oppilaa|alaikäi|lapsi|lasten/i],
  identifier: ['Yksilöivä tunniste', /tunnist|numero|sähköpost/i],
  voice: ['Ääni tai sanelu', /sanel|äänit|ääni/i],
  access: ['Tietojen näkyvyys', /käyttöoike|näkyvyy|salassap|pääsy/i],
} as const
export type Concept = keyof typeof concepts
export function conceptTags(idea: Idea): Concept[] {
  const text = Object.values(idea)
    .flat()
    .filter((v) => typeof v === 'string')
    .join(' ')
  return (Object.keys(concepts) as Concept[]).filter((key) => concepts[key][1].test(text))
}
export function makeProfile(idea: Idea) {
  const sample = examples.findIndex((e) =>
    fields.every(([k]) => JSON.stringify(idea[k]) === JSON.stringify(e[k])),
  )
  return {
    sample,
    fields: fields.map(([k, , type]) => {
      const value = idea[k]
      if (!supplied(value)) return 'missing'
      if (type === 'boolean') return value ? 'yes' : 'no'
      return /selvitetään|ei tiedossa|avoinna|ei määritelty/i.test(String(value))
        ? 'uncertain'
        : 'described'
    }),
    signals: signals(idea),
    concepts: conceptTags(idea),
  }
}
export type Profile = ReturnType<typeof makeProfile>
export function fromProfile(input: unknown): Idea {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw Error('Virheellinen profiili.')
  const p = input as ReturnType<typeof makeProfile>
  if (
    Object.keys(p).sort().join() !== 'concepts,fields,sample,signals' ||
    !Number.isInteger(p.sample) ||
    p.sample < -1 ||
    p.sample >= examples.length
  )
    throw Error('Virheellinen profiili.')
  if (
    !Array.isArray(p.fields) ||
    p.fields.length !== fields.length ||
    !p.signals ||
    typeof p.signals !== 'object' ||
    Object.keys(p.signals).sort().join() !== Object.keys(signals({})).sort().join() ||
    !Object.values(p.signals).every((v) => typeof v === 'boolean')
  )
    throw Error('Virheelliset signaalit.')
  if (
    !Array.isArray(p.concepts) ||
    p.concepts.length > Object.keys(concepts).length ||
    p.concepts.some((k) => typeof k !== 'string' || !Object.hasOwn(concepts, k))
  )
    throw Error('Virheellinen aiheluokka.')
  const idea: Idea = {}
  for (const [i, [key, , type]] of fields.entries()) {
    const value = p.fields[i]
    if (value === 'missing') continue
    if (type === 'boolean') {
      if (!['yes', 'no'].includes(value)) throw Error('Virheellinen valinta.')
      Object.assign(idea, { [key]: value === 'yes' })
    } else {
      if (!['described', 'uncertain'].includes(value)) throw Error('Virheellinen kenttätila.')
      const label = value === 'uncertain' ? 'Selvitetään' : 'Kuvattu'
      Object.assign(idea, { [key]: type === 'list' ? [label] : label })
    }
  }
  if (p.sample >= 0) return examples[p.sample]
  const labels: string[] = p.concepts.map((k) => concepts[k][0])
  if (p.signals.emotion) labels.push('Kasvoista pääteltävä tunnetila')
  if (p.signals.workplace) labels.push('Työpaikka tai oppilaitos')
  if (p.signals.publicDecision) labels.push('Viranomainen')
  if (p.signals.impact) labels.push('Päätöksen merkittävä vaikutus')
  if (p.signals.healthData) idea.personal_data = ['Terveystietoon viittaava kuvaus']
  if (p.signals.health) labels.push('Potilastieto')
  if (labels.length) idea.service_name = labels.join(' · ')
  return idea
}
