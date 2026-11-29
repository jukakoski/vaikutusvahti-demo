// Only the finite values produced here may cross the hosted application's boundary.
import { fields, supplied, type Idea } from './case.ts'
import { participantFields, participantTags, type ParticipantTag } from './participants.ts'
import { examples } from './examples.ts'
export function signals(idea: Idea) {
  const context = [
    idea.purpose,
    idea.service_name,
    ...(idea.data_subjects ?? []),
    ...(idea.personal_data ?? []),
    ...(idea.data_sources ?? []),
  ]
    .join(' ')
    .toLocaleLowerCase('fi')
  return {
    workplace: /työpaik|työntekij|työpist|oppilai|oppilaa/.test(context),
    emotion:
      /tunnetil|tuntei|tunneanal|tunnetul/.test(context) &&
      /biometri|kasvo|kamera|äänensävy/.test(context),
    publicDecision: /kunna|viranomai|virkailij|viranhaltij/.test(context),
    health: /potila|potilastie|kotihoito|kotihoido|terveystie|hoitokertom/.test(context),
    healthData: (idea.personal_data ?? []).some(
      (text) => !/\bei\b/i.test(text) && /diagnoos|terveystie|lääkitys|hoitokertom/i.test(text),
    ),
    impact: /hylk|hylät|etuus|avustus|irtisano|lainahakemu|päätöksen|päättää asian/i.test(context),
  }
}
const concepts = {
  summary: ['Tiivistelmän luonnostelu', /tiivist|yhteenve|luonnost|kirjaami/i],
  schedule: ['Vuorojen tai varausten ehdottaminen', /vuoro|varau|aikataulu|paikkavaihto/i],
  answer: ['Kysymyksiin vastaaminen', /kysy|kysymyk|neuvon|vastaus|chatbot/i],
  rank: ['Pisteytys tai järjestäminen', /pisteyt|järjestyk|profiloi|luokit/i],
  decision: ['Yksilöön vaikuttava ratkaisu', /hylk|hylät|päätök|avustus|ratkaisu/i],
  surveillance: ['Henkilöiden seuranta', /seuran|valvon|kamer|tarkkai/i],
  health: ['Sosiaali- tai terveyspalvelu', /potila|kotiho|tervey|hoitaja|lääkär/i],
  worker: ['Työelämän henkilötiedot', /työntekij|henkilöstö|työpaik|työvuoro/i],
  identifier: ['Yksilöivä tunniste', /tunnist|numero|sähköpost/i],
  voice: ['Ääni tai sanelu', /sanel|äänit|ääni/i],
  access: ['Tietojen näkyvyys', /käyttöoike|näkyvyy|salassap|pääsy/i],
} as const
export type Concept =
  | keyof typeof concepts
  | ParticipantTag
  | 'children'
  | 'largeScope'
  | 'publicMonitoring'
  | 'qualifiedRisk'
  | 'significantEffect'
const additionalConcepts = [
  ...participantFields.flatMap(([child, , support]) => [child, support]),
  'children',
  'largeScope',
  'publicMonitoring',
  'qualifiedRisk',
  'significantEffect',
]
export const profileConcepts = [...Object.keys(concepts), ...additionalConcepts]
export function conceptTags(idea: Idea): Concept[] {
  const text = Object.values(idea)
    .flat()
    .filter((v) => typeof v === 'string')
    .join(' ')
  const tags: Concept[] = (Object.keys(concepts) as (keyof typeof concepts)[]).filter((key) =>
    concepts[key][1].test(text),
  )
  tags.push(...participantTags(idea))
  const scope = idea.scale ?? ''
  if (/laajamittai/i.test(scope) && !/\bei\b|rajattu|selvitetään|avoinna|\?/i.test(scope))
    tags.push('largeScope')
  const purpose = idea.purpose ?? ''
  if (
    /oikeusvaikut|merkittävä.{0,18}vaikut|avustu|etuu|luotto|lainahakemu|irtisano|rekrytoi|hoitoon pääs/i.test(
      purpose,
    )
  )
    tags.push('significantEffect')
  if (
    /yleisölle avo|julkis(?:en|ta|ella) (?:til|alu)/i.test(purpose) &&
    /järjestelmälli|systemaatti/i.test(purpose) &&
    /valvo|seura/i.test(purpose) &&
    !/\bei\b|\?/i.test(purpose)
  )
    tags.push('publicMonitoring')
  if (
    /\bei\b|\beikä\b|\bilman\b.{0,30}(?:kamera|tunne|seuran)|\?/i.test(purpose) &&
    /tunnetil|tuntei|kamera|hylk|seuran/i.test(purpose)
  )
    tags.push('qualifiedRisk')
  return tags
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
    p.concepts.length > Object.keys(concepts).length + additionalConcepts.length ||
    p.concepts.some((k) => typeof k !== 'string' || !profileConcepts.includes(k))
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
  const labels: string[] = p.concepts
    .filter((k): k is keyof typeof concepts => Object.hasOwn(concepts, k))
    .map((k) => concepts[k][0])
  if (p.signals.emotion) labels.push('Kasvoista pääteltävä tunnetila')
  if (p.signals.workplace) labels.push('Työpaikka tai oppilaitos')
  if (p.signals.publicDecision) labels.push('Viranomainen')
  if (p.signals.impact) labels.push('Päätöksen merkittävä vaikutus')
  if (p.signals.healthData) idea.personal_data = ['Terveystietoon viittaava kuvaus']
  if (p.signals.health) labels.push('Potilastieto')
  if (labels.length) idea.service_name = labels.join(' · ')
  return idea
}
