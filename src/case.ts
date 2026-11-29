export const groups = [
  'Tapaus ja tarkoitus',
  'Ihmiset ja tiedot',
  'Käsittely ja valvonta',
  'Palvelu ja elinkaari',
] as const
export const fields = [
  ['case_id', 'Tapauksen tunnus', 'text', 0],
  ['service_name', 'Idean nimi', 'text', 0],
  ['purpose', 'Käyttötarkoitus', 'text', 0],
  ['users', 'Käyttäjäroolit', 'list', 1],
  ['data_subjects', 'Rekisteröidyt', 'list', 1],
  ['personal_data', 'Henkilötiedot', 'list', 1],
  ['special_categories', 'Erityisiä henkilötietoryhmiä', 'boolean', 1],
  ['automated_decision_making', 'Automaattista päätöksentekoa', 'boolean', 2],
  ['human_review', 'Ihmisen tarkastus', 'boolean', 2],
  ['data_sources', 'Tietolähteet', 'list', 2],
  ['recipients', 'Vastaanottajat', 'list', 2],
  ['retention', 'Säilytys ja poisto', 'text', 3],
  ['model_service', 'Mallipalvelu', 'text', 3],
  ['training_use', 'Tietojen käyttö mallin koulutukseen', 'boolean', 3],
  ['cross_border_transfer', 'Kansainväliset tiedonsiirrot', 'text', 3],
  ['scale', 'Käsittelyn laajuus', 'text', 3],
  ['vulnerable_data_subjects', 'Haavoittuvassa asemassa olevia', 'boolean', 1],
  ['open_questions', 'Avoimet kysymykset', 'list', 3],
] as const
export type Key = (typeof fields)[number][0]
type Values = { text: string; list: string[]; boolean: boolean }
export type Idea = { [F in (typeof fields)[number] as F[0]]?: Values[F[2]] }
export const limit = 96000
export function parseIdea(input: unknown): Idea {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw Error('JSONin tulee sisältää yksi tapaus objektina.')
  const pairs = Object.entries(input)
  if (!pairs.length) throw Error('Tiedostossa ei ole tapauksen kenttiä.')
  for (const [key, value] of pairs) {
    const field = fields.find((f) => f[0] === key)
    if (!field) throw Error('Tiedostossa on tuntematon kenttä. Käytä 18 kentän tapausmuotoa.')
    const shortText = (s: unknown) => typeof s === 'string' && s.length <= 4000
    const ok =
      field[2] === 'list'
        ? Array.isArray(value) && value.length <= 60 && value.every(shortText)
        : field[2] === 'text'
          ? shortText(value)
          : typeof value === 'boolean'
    if (!ok) throw Error('Tarkista kentän tyyppi tai pituus: ' + field[1] + '.')
  }
  return { ...input } as Idea
}
export function supplied(value: Idea[Key]) {
  if (typeof value === 'boolean') return true
  return Array.isArray(value) ? value.some((s) => s.trim()) : Boolean(value?.trim())
}
export type Stage = 'intake' | 'screen' | 'risk'
export const stages = {
  intake: {
    title: 'Lähtötiedot ja puutteet',
    action: 'Arvioi lähtötiedot',
    role: 'Lähtötietojen tarkastaja',
  },
  screen: {
    title: 'DPIA-tarpeen alustava seulonta perusteluineen',
    action: 'Seulo DPIA-tarve',
    role: 'Tietosuojan arvioija',
  },
  risk: {
    title: 'Riskit ja suojatoimien luonnos',
    action: 'Luonnostele suojatoimet',
    role: 'Riskien arvioija',
  },
} as const
