import { childEvidenceField, supportEvidenceField } from './participants.ts'
import { fields, type Key } from './case.ts'
import type { Profile } from './profile.ts'

export type Screening = {
  level: 'strong' | 'insufficient' | 'noClearIndicators'
  reasons: string[]
  clarify: string[]
  next: string
}
export const screeningTitles = {
  strong: 'Selvät viitteet DPIA:n tarpeesta',
  insufficient: 'DPIA-tarvetta ei vielä voi arvioida luotettavasti',
  noClearIndicators: 'Selviä viitteitä DPIA:n tarpeesta ei tunnistettu',
}
export function screenProfile(profile: Profile): Screening {
  const states = new Map(fields.map(([key], i) => [key, profile.fields[i]]))
  const yes = (key: Key) => states.get(key) === 'yes'
  const core: Key[] = [
    'purpose',
    'data_subjects',
    'personal_data',
    'scale',
    'automated_decision_making',
    'special_categories',
    'vulnerable_data_subjects',
  ]
  if (yes('automated_decision_making')) core.push('human_review')
  const clarify = fields
    .filter(([key]) => core.includes(key) && ['uncertain', 'missing'].includes(states.get(key)!))
    .map(([, label]) => String(label))
  const { signals, concepts } = profile
  const reasons: string[] = []
  const strong: string[] = []
  const sensitive = yes('special_categories')
  if (signals.emotion && signals.workplace && !concepts.includes('qualifiedRisk')) {
    strong.push(
      'Kuvauksen mukaan ihmisen tunnetilaa päätellään työssä tai opetuksessa. Henkilökohtaisten ominaisuuksien arviointi ja valta-asetelma yhdessä viittaavat korkeaan riskiin.',
    )
  }
  if (
    yes('automated_decision_making') &&
    signals.impact &&
    concepts.includes('significantEffect') &&
    states.get('human_review') === 'no' &&
    !concepts.includes('qualifiedRisk')
  ) {
    strong.push(
      'Yksilöpäätöksessä käytetään automaatiota, kuvauksessa on viite merkittävästä vaikutuksesta ja ihmisen tarkastus on merkitty puuttuvaksi.',
    )
  }
  if (sensitive && concepts.includes('largeScope'))
    strong.push(
      'Erityisten henkilötietoryhmien käsittely on ilmoitettu ja laajuus on kuvattu laajamittaiseksi.',
    )
  if (concepts.includes('largeScope') && concepts.includes('publicMonitoring'))
    strong.push(
      'Kuvauksessa yhdistyvät yleisölle avoimen alueen järjestelmällinen valvonta ja laajamittainen käsittely.',
    )
  const childField = childEvidenceField(concepts)
  if (childField && !yes('vulnerable_data_subjects')) {
    reasons.push(
      states.get('vulnerable_data_subjects') === 'no'
        ? 'Osallistujien kuvaus viittaa lapsiin, mutta haavoittuvuutta koskeva valinta on Ei. Tarkista ristiriita ennen ratkaisun kirjaamista.'
        : 'Osallistujien kuvaus viittaa lapsiin. Haavoittuvuutta koskeva valinta puuttuu.',
    )
    if (!clarify.includes('Haavoittuvassa asemassa olevia'))
      clarify.push('Haavoittuvassa asemassa olevia')
  } else if (supportEvidenceField(concepts) && !yes('vulnerable_data_subjects')) {
    reasons.push(
      'Kuvaus viittaa tuen tarpeeseen tai riippuvuussuhteeseen. Selvitä, pystyykö osallistuja käyttämään oikeuksiaan.',
    )
    if (!clarify.includes('Haavoittuvassa asemassa olevia'))
      clarify.push('Haavoittuvassa asemassa olevia')
  } else if (yes('vulnerable_data_subjects')) {
    reasons.push(
      'Haavoittuvassa asemassa olevia on merkitty Kyllä. Arvioi, miten helposti henkilö tunnistaa itseensä kohdistuvan haitan ja saa siihen apua.',
    )
  }
  if (strong.length)
    return {
      level: 'strong',
      reasons: [...strong, ...reasons],
      clarify,
      next: 'Rekisterinpitäjä selvittää mahdollisen käsittelyesteen ja valmistelee vaikutustenarvioinnin ennen suunniteltua käsittelyä, jos valmistelu jatkuu.',
    }
  if (sensitive || signals.healthData)
    reasons.push(
      'Kuvauksessa on viite erityisten tai terveystietojen käsittelyyn. Arvion kannalta ratkaisevat käyttötapa ja laajuus.',
    )
  if (yes('automated_decision_making'))
    reasons.push(
      'Automaattista päätöksentekoa on ilmoitettu. Selvitä päätöksen vaikutus henkilöön ja ihmisen todellinen osallistuminen.',
    )
  if (
    concepts.includes('rank') ||
    concepts.includes('surveillance') ||
    concepts.includes('publicMonitoring') ||
    concepts.includes('qualifiedRisk')
  )
    reasons.push(
      'Arvioinnin, seurannan tai niiden rajauksen merkitys on tarkennettava käyttötarkoituksesta.',
    )
  if (concepts.includes('children') && !yes('vulnerable_data_subjects'))
    reasons.push(
      'Kuvauksessa mainitaan lapsia tai oppilaita. Tarkista heidän asemansa ennen seulonnan ratkaisua.',
    )
  if (clarify.length || reasons.length) {
    if (!reasons.length)
      reasons.push('Korkean riskin tunnusmerkkejä ei voida punnita näillä lähtötiedoilla.')
    return {
      level: 'insufficient',
      reasons,
      clarify,
      next: 'Prosessivastaava tarkentaa avoimet kohdat. Rekisterinpitäjä uusii seulonnan täydennetyillä tiedoilla.',
    }
  }
  return {
    level: 'noClearIndicators',
    reasons: [
      'Tarkoitus, tietoryhmät ja käsittelyn laajuus on kuvattu. Annetuista vastauksista ei noussut tässä seulonnassa selvää korkean riskin tunnusmerkkiä.',
    ],
    clarify,
    next: 'Rekisterinpitäjä tarkistaa kriteerit ja soveltuvan viranomaisluettelon sekä kirjaa oman perustellun ratkaisunsa.',
  }
}
