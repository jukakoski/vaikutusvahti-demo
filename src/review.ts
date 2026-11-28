export const fields = [
  {
    id: 'purpose',
    title: 'Käsittelyn tarkoitus',
    article: '35(7)(a)',
    question: 'Mikä on lokin käyttötarkoitus ja mitä tietoja kerätään?',
  },
  {
    id: 'necessity',
    title: 'Tarpeellisuus ja oikeasuhtaisuus',
    article: '35(7)(b)',
    question: 'Miksi samaan tarkoitukseen tarvitaan tunnisteellista tietoa?',
  },
  {
    id: 'retention',
    title: 'Säilytys ja poistaminen',
    article: '35(7)(b)',
    question: 'Mikä on perusteltu säilytysaika ja miten poistuminen todennetaan?',
  },
  {
    id: 'risk',
    title: 'Vaikutus varaajan oikeuksiin',
    article: '35(7)(c)',
    question: 'Miten varaajalle aiheutuva haitta on arvioitu?',
  },
  {
    id: 'safeguard',
    title: 'Suojaustoimet ja näyttö',
    article: '35(7)(d)',
    question: 'Mikä rajaa näkyvyyttä ja millä näytöllä suojaus tarkistetaan?',
  },
] as const
export type FieldId = (typeof fields)[number]['id']
export type CaseId = 'open' | 'documented'
type Fact = { source: string; text: string; status: 'documented' | 'uncertain' }
const purpose: Fact = {
  source: 'Kuvitteellinen suunnitelma §1',
  text: 'Tilavarauksen muutokset kirjataan häiriöselvitykseen. Lokissa on vaihtuva varaajatunniste, ajankohta ja toimenpide.',
  status: 'documented',
}
const necessity: Fact = {
  source: 'Kuvitteellinen vaihtoehtovertailu §2',
  text: 'Pelkkä tapahtumalaskuri ei yhdistä keskenään riitautettuja muutoksia. Vaihtuva tunniste korvaa pysyvän käyttäjätunnuksen.',
  status: 'documented',
}
const risk: Fact = {
  source: 'Kuvitteellinen riskityöpaja §3',
  text: 'Tapahtumien yhdistäminen voi paljastaa henkilön läsnäolon. Virheellinen tulkinta voi johtaa perusteettomaan selvitykseen.',
  status: 'documented',
}
const samples: Record<CaseId, Partial<Record<FieldId, Fact>>> = {
  open: {
    purpose,
    necessity,
    risk,
    safeguard: {
      source: 'Kuvitteellinen luonnos §4',
      text: 'Käyttöoikeusrajauksesta keskusteltiin. Testitulos ja hyväksytty toteutuskuvaus puuttuvat.',
      status: 'uncertain',
    },
  },
  documented: {
    purpose,
    necessity,
    risk,
    retention: {
      source: 'Kuvitteellinen poistotesti §5',
      text: 'Selvitysaika on 14 päivää. Ajastettu poisto varmennettiin synteettisellä 15 päivän ikäisellä rivillä.',
      status: 'documented',
    },
    safeguard: {
      source: 'Kuvitteellinen testiraportti §6',
      text: 'Vain selvittäjän rooli saa lukea lokin. Tavallisen varaajan pääsy estyi testissä. Tarkistus uusitaan roolimuutoksessa.',
      status: 'documented',
    },
  },
}
export function inspect(caseId: CaseId) {
  return fields.map((field) => {
    const fact = samples[caseId][field.id]
    return {
      ...field,
      status: fact?.status ?? ('missing' as const),
      source: fact?.source ?? 'Lähde puuttuu',
      text: fact?.text ?? 'Aineistossa ei ole kuvausta.',
    }
  })
}
export const actions = {
  clarify: 'Pyydä täydennystä',
  forward: 'Siirrä asiantuntijan jatkoarvioon',
} as const
export function recordReview(
  caseId: CaseId,
  action: keyof typeof actions,
  reason: string,
  reviewer: string,
  at = new Date(),
) {
  if (!['Prosessivastaava', 'Tietosuoja-asiantuntija'].includes(reviewer))
    throw new Error('Valitse arvioijan rooli.')
  if (reason.trim().length < 12 || reason.trim().length > 400)
    throw new Error('Anna 12–400 merkin perustelu.')
  const findings = inspect(caseId)
  if (
    !Object.hasOwn(actions, action) ||
    (action === 'forward' && findings.some((f) => f.status !== 'documented'))
  )
    throw new Error('Avoimet kohdat edellyttävät täydennyspyyntöä.')
  return {
    at: at.toISOString(),
    caseId,
    reviewer,
    action: actions[action],
    reason: reason.trim(),
    evidence: findings.map(({ id, status, source }) => ({ id, status, source })),
  }
}
