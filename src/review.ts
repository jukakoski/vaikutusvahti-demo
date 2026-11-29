import { childEvidenceField, supportEvidenceField, participantTags } from './participants.ts'
import { makeProfile, signals, type Profile } from './profile.ts'
export { signals } from './profile.ts'
import { screenProfile, screeningTitles, type Screening } from './screening.ts'
import type { Usage, RunTiming } from './assessment-events.ts'
import { fields, supplied, type Idea, type Key, type Stage } from './case.ts'
import { sources, type SourceId } from './sources.ts'

export type Kind =
  | 'Lakivaroitus'
  | 'Mahdollinen riski'
  | 'Puuttuva tieto'
  | 'Tarkistettava'
  | 'Ristiriita'
export type Finding = {
  id: string
  kind: Kind
  title: string
  detail: string
  field: Key
  relatedField?: Key
  source: SourceId
  role: string
  task: string
}
export type AttachmentRef = { doc: 1 | 4; page: number; source: SourceId }
export type IndexedRef = {
  id: string
  kind: 'law' | 'guidance'
  title: string
  section: string
  url: string
  excerpt: string
  topic?: SourceId
}
export type ModelReview = { analysis: string; question: string; source: SourceId; usage?: Usage }
export type Result = {
  findings: Finding[]
  references: AttachmentRef[]
  indexed?: IndexedRef[]
  library: string
  mode: string
  timing?: RunTiming
  ai?: ModelReview
  screening?: Screening
  model?: string
}
const pending = /selvitetään|ei tiedossa|avoinna|ei määritelty|täsmentyy|ei päätetty/i
function row(
  id: string,
  kind: Kind,
  title: string,
  detail: string,
  field: Key,
  source: SourceId,
  role: string,
  task: string,
): Finding {
  return { id, kind, title, detail, field, source, role, task }
}
export function warnings(idea: Idea): Finding[] {
  const s = signals(idea),
    items: Finding[] = []
  if (s.emotion && s.workplace)
    items.push(
      row(
        'emotion',
        'Lakivaroitus',
        'Selvitä tunteiden päättelyn kielto',
        'Kuvauksen tunnusmerkit viittaavat biometriseen tunnetulkintaan työssä tai opetuksessa. Pysäytä valmistelu oikeudelliseen tarkastukseen. Tarkoitus ja mahdollisen poikkeuksen näyttö ratkaisevat.',
        'purpose',
        'emotion',
        'Juristi',
        'Tarkista biometrinen menetelmä, käyttöympäristö ja mahdollinen lääketieteellinen tai turvallisuustarkoitus.',
      ),
    )
  if (idea.automated_decision_making === true && idea.human_review !== true)
    items.push(
      row(
        'decision',
        'Lakivaroitus',
        'Selvitä automaattisen ratkaisun oikeudelliset ehdot',
        s.impact
          ? 'Kuvaus viittaa merkittävään yksilöpäätökseen. Ihmisen tosiasiallinen osallistuminen ja mahdollinen 22(2) artiklan poikkeus on todennettava.'
          : 'Päätöksen vaikutus henkilöön on selvitettävä. Artiklan soveltuminen riippuu vaikutuksen merkittävyydestä ja yksinomaisesta automaatiosta.',
        'automated_decision_making',
        'automated',
        'Rekisterinpitäjä',
        'Yksilöi vaikutus, poikkeusperuste ja oikeus ihmisen käsittelyyn ennen etenemistä.',
      ),
    )
  if (idea.special_categories === true)
    items.push(
      row(
        'special',
        'Lakivaroitus',
        'Erityisten tietojen käsittelyedellytys on osoitettava',
        'Ilmoitettu tietoryhmä edellyttää sekä 6 artiklan perusteen että soveltuvan 9(2) artiklan poikkeuksen selvittämistä.',
        'special_categories',
        'sensitive',
        'Tietosuojajuristi',
        'Nimeä täsmällinen poikkeus ja pyydä sitä tukeva näyttö.',
      ),
    )
  if (s.healthData && idea.special_categories !== true)
    items.push(
      row(
        'health-conflict',
        'Lakivaroitus',
        'Tarkista terveystietojen luokittelu',
        idea.special_categories === false
          ? 'Henkilötietojen kuvaus viittaa terveystietoon, vaikka erityiset henkilötietoryhmät on merkitty valinnalla Ei.'
          : 'Henkilötietojen kuvaus viittaa terveystietoon. Erityisten henkilötietoryhmien valinta puuttuu.',
        'personal_data',
        'sensitive',
        'Tietosuojajuristi',
        'Vertaa henkilötietojen luetteloa erityisten tietojen valintaan ja varmista 9 artiklan soveltuminen.',
      ),
    )
  return items
}
export function participantFinding(
  idea: Idea,
  stage: Stage,
  tags: readonly string[] = participantTags(idea),
): Finding | undefined {
  const relatedField = childEvidenceField(tags)
  const selected = idea.vulnerable_data_subjects
  const field = 'vulnerable_data_subjects'
  if (relatedField && selected !== true) {
    const conflict = selected === false
    return {
      ...row(
        conflict ? 'children-conflict' : 'children-unset',
        conflict ? 'Ristiriita' : 'Puuttuva tieto',
        conflict
          ? 'Lasten osallistuminen ja Ei-valinta ovat ristiriidassa'
          : 'Lasten osallistuminen edellyttää haavoittuvuuden merkitsemistä',
        'Kohta ”' +
          fields.find(([k]) => k === relatedField)![1] +
          '” viittaa lasten osallistumiseen. Kentässä ”Haavoittuvassa asemassa olevia” on ' +
          (conflict ? 'valittu Ei.' : 'valitsematta Kyllä tai Ei.'),
        field,
        'transparency',
        'Prosessivastaava',
        'Jos lasten henkilötietoja käsitellään, valitse Kyllä. Jos kuvaus koskee vain aikuisia, täsmennä osallistujien kuvaus. Aja arvio uudelleen.',
      ),
      relatedField,
    }
  }
  const support = supportEvidenceField(tags)
  if (!relatedField && support) {
    const confirmed = selected === true
    const missing = selected === undefined
    const stageTask = {
      intake:
        'Nimeä tuen järjestäjä ja kuvaa, miten osallistuja saa apua tietojensa tarkistamiseen.',
      screen:
        'Arvioi, voiko henkilö vastustaa käsittelyä ja saada virheen oikaistua. Kirjaa vaikutus DPIA-seulontaan.',
      risk: 'Testaa avustettu korjauspyyntö ja kirjaa, saako osallistuja apua ajoissa.',
    }
    return {
      ...row(
        confirmed ? 'support-protection' : missing ? 'support-unset' : 'support-check',
        confirmed ? 'Mahdollinen riski' : missing ? 'Puuttuva tieto' : 'Tarkistettava',
        confirmed
          ? 'Varmista avun saatavuus'
          : missing
            ? 'Täydennä osallistujan tuen tarvetta koskeva valinta'
            : 'Tarkista tuen tarve ja Ei-valinta',
        'Kohta ”' +
          fields.find(([k]) => k === support)![1] +
          '” viittaa avuntarpeeseen tai riippuvuussuhteeseen. Haavoittuvuuden valinta on ' +
          (confirmed ? 'Kyllä.' : missing ? 'antamatta.' : 'Ei.'),
        field,
        confirmed ? 'transparency' : 'dpia',
        stage === 'screen' ? 'Rekisterinpitäjä' : 'Palvelun omistaja',
        confirmed
          ? stageTask[stage]
          : 'Selvitä, miten osallistuja voi käyttää oikeuksiaan. Täydennä valinta tai perustele kuvaus ja arvioi tapaus uudelleen.',
      ),
      relatedField: support,
    }
  }
  if (selected !== true) return
  const group = relatedField ? 'Lapsi' : 'Haavoittuvassa asemassa oleva henkilö'
  const task = {
    intake: relatedField
      ? 'Kuvaa, miten lapselle kerrotaan hänen tietojensa käytöstä ja keneltä hän saa apua virheen korjaamiseen.'
      : 'Täsmennä, ketkä tarvitsevat tukea, missä tilanteessa ja keneltä he saavat apua tietojensa tarkistamiseen.',
    screen:
      'Kirjaa, miten ryhmän asema vaikuttaa haitan vakavuuteen ja mahdollisuuteen hakea oikaisua. Punnitse myös käsittelyn tarkoitus ja laajuus DPIA-seulonnassa.',
    risk: relatedField
      ? 'Kokeile lapsen ikätasoon sopivalla esimerkillä, löytääkö hän avun ja pystyykö hän pyytämään virheen korjaamista. Kirjaa tulos ja jäljelle jäävä haitta.'
      : 'Testaa avustetun asioinnin polku kuvitteellisella virhetilanteella. Kirjaa, saako henkilö apua virheen korjaamiseen ajoissa.',
  }
  return {
    ...row(
      'vulnerable-group',
      'Mahdollinen riski',
      relatedField
        ? 'Varmista, että lapsi ymmärtää tietojensa käytön'
        : 'Selvitä haavoittuvan ryhmän tuen tarve',
      'Haavoittuvassa asemassa olevia on merkitty Kyllä. ' +
        group +
        ' voi jäädä ilman apua, jos hän ei ymmärrä, miten tietoja käytetään tai miten virheen voi korjata.',
      field,
      'transparency',
      stage === 'screen' ? 'Rekisterinpitäjä' : 'Palvelun omistaja',
      task[stage],
    ),
    relatedField,
  }
}
export function needsAttention(f: Finding) {
  return (
    f.kind === 'Lakivaroitus' ||
    f.kind === 'Ristiriita' ||
    (f.field === 'vulnerable_data_subjects' && !f.id.startsWith('field-'))
  )
}
export function assess(idea: Idea, stage: Stage, profile?: Profile): Finding[] {
  const s = signals(idea),
    items = warnings(idea)
  const participant = participantFinding(idea, stage, profile?.concepts)
  if (participant) items.push(participant)
  const add = (...args: Parameters<typeof row>) => items.push(row(...args))
  if (stage === 'intake') {
    for (const [key, label] of fields) {
      const value = idea[key],
        absent = !supplied(value)
      const uncertain = pending.test(Array.isArray(value) ? value.join(' ') : String(value ?? ''))
      if (absent || uncertain)
        add(
          'field-' + key,
          absent ? 'Puuttuva tieto' : 'Tarkistettava',
          label,
          absent
            ? 'Pakollinen lähtötieto puuttuu. Täydennä kenttä, jotta sen sisältö voidaan arvioida.'
            : 'Kentässä on keskeneräiseksi ilmoitettua tietoa.',
          key,
          key === 'retention' ? 'retention' : key === 'cross_border_transfer' ? 'transfer' : 'dpia',
          'Prosessivastaava',
          'Täsmennä kohta ”' + label + '” ja kirjaa tiedon omistaja.',
        )
    }
    if (idea.open_questions?.some((q) => q.trim()))
      add(
        'open',
        'Tarkistettava',
        'Avoimet kysymykset tarvitsevat vastauksen',
        'Tapauksen laatija on merkinnyt keskeneräisiä selvityksiä.',
        'open_questions',
        'dpia',
        'Palvelun omistaja',
        'Sovi jokaiselle avoimelle kysymykselle vastuuhenkilö ja määräaika.',
      )
    if (supplied(idea.purpose))
      add(
        'basis',
        'Tarkistettava',
        'Vahvista käsittelyn peruste ja tarpeellisuus',
        'Lomake ei yksin osoita oikeusperustetta eikä sitä, että tavoite edellyttää kaikkia ilmoitettuja tietoja.',
        'purpose',
        'basis',
        'Rekisterinpitäjä',
        'Kirjaa käsittelyperuste ja kokeile, riittävätkö suppeammat tiedot.',
      )
    if (!supplied(idea.purpose) && !items.some((f) => f.kind !== 'Puuttuva tieto')) {
      const given = fields.find(([key]) => supplied(idea[key]))
      if (given)
        add(
          'context',
          'Tarkistettava',
          'Tarkenna annetun tiedon asiayhteys',
          'Annetun vastauksen merkitys käsittelylle riippuu idean käyttötarkoituksesta.',
          given[0],
          'basis',
          'Prosessivastaava',
          'Kuvaa, mihin tehtävään ideaa käytettäisiin.',
        )
    }
    if (s.health)
      add(
        'care',
        'Tarkistettava',
        'Todenna asiakastietojen käyttöoikeudet',
        'Sote-tietoihin viittaava kuvaus nostaa esiin tehtäväkohtaisen pääsyn ja lokien tarkastamisen.',
        'data_sources',
        'care',
        'Tietojärjestelmän omistaja',
        'Testaa käyttövaltuus ja selvitä, kuka valvoo lokia.',
      )
  }
  if (stage === 'screen') {
    const verdict = screenProfile(profile ?? makeProfile(idea))
    add(
      'threshold',
      verdict.level === 'strong'
        ? 'Mahdollinen riski'
        : verdict.level === 'insufficient'
          ? 'Puuttuva tieto'
          : 'Tarkistettava',
      screeningTitles[verdict.level],
      verdict.reasons.join(' '),
      'scale',
      'dpia',
      'Rekisterinpitäjä',
      verdict.next,
    )
    if (s.publicDecision && idea.automated_decision_making)
      add(
        'admin',
        'Lakivaroitus',
        'Tarkista viranomaisratkaisun edellytykset',
        'Hallintoasian päättävä automaattinen ratkaisu vaatii soveltuvan menettelyn.',
        'purpose',
        'admin',
        'Hallintojuristi',
        'Selvitä tapauskohtainen harkinta, käsittelysäännöt ja oikeussuoja.',
      )
    if (s.workplace)
      add(
        'employee',
        'Tarkistettava',
        'Työntekijätiedon tarpeellisuus',
        'Työntekijän asema voi rajoittaa mahdollisuutta vastustaa arviointia.',
        'data_subjects',
        'employees',
        'Henkilöstöhallinto',
        'Perustele välitön tarpeellisuus ja arvioi vähemmän puuttuva vaihtoehto.',
      )
  }
  if (stage === 'risk') {
    if (idea.automated_decision_making || idea.human_review === false)
      add(
        'wrong-decision',
        'Mahdollinen riski',
        'Virheellinen ratkaisu voi jäädä voimaan',
        'Virheellinen päätelmä voi estää henkilön pääsyn palveluun ennen kuin hän saa asiansa oikaistuksi.',
        'human_review',
        'automated',
        'Palvelun omistaja',
        'Simuloi väärä kielteinen tulos ja mittaa, pääseekö henkilö ajoissa ihmisen käsittelyyn.',
      )
    else if (s.workplace && s.emotion)
      add(
        'wrong-inference',
        'Mahdollinen riski',
        'Väärä tunnetulkinta voi vaikuttaa työvuoroihin',
        'Työntekijä voi joutua perusteettoman arvion kohteeksi. Suojatoimen suunnittelu ei poista kieltokysymystä.',
        'purpose',
        'emotion',
        'Työsuojelu',
        'Rajaa tunnetulkinta pois ja arvioi tunnisteeton vaihtoehto.',
      )
    else if (supplied(idea.recipients) || supplied(idea.personal_data) || s.health)
      add(
        'disclosure',
        'Mahdollinen riski',
        'Tieto voi näkyä sivulliselle',
        'Väärin rajattu vastaanottajajoukko voi paljastaa henkilön asian toiselle käyttäjälle. Haitan todennäköisyys ja vakavuus ovat avoinna.',
        'recipients',
        s.health ? 'care' : 'measures',
        'Tietoturvavastaava',
        'Kokeile synteettisellä rivillä väärää käyttäjäroolia ja kirjaa pääsytestin tulos.',
      )
    add(
      'residual',
      'Tarkistettava',
      'Arvioi jäljelle jäävä haitta',
      'Suojatoimesta tarvitaan testinäyttö ja uusi arvio vakavuudesta ja todennäköisyydestä.',
      'open_questions',
      'residual',
      'Rekisterinpitäjä',
      'Kirjaa jäännösriski. Jos se jää korkeaksi, selvitä ennakkokuuleminen ennen käsittelyä.',
    )
  }
  if (idea.training_use)
    add(
      'training',
      'Mahdollinen riski',
      'Koulutuskäytölle tarvitaan erillinen arvio',
      'Toissijainen käyttö voi ulottua rekisteröidyn odotuksia pidemmälle.',
      'training_use',
      'purpose',
      'Rekisterinpitäjä',
      'Selvitä koulutuksen tarkoitus ja oikeusperuste sekä mahdollisuus poistaa koulutuskäyttö.',
    )
  if (
    stage !== 'screen' &&
    (pending.test(idea.cross_border_transfer ?? '') ||
      /yhdysval|kolman|eta:n ulkopuolelle siir/i.test(idea.cross_border_transfer ?? ''))
  ) {
    if (!items.some((x) => x.id === 'field-cross_border_transfer'))
      add(
        'transfer',
        'Tarkistettava',
        'Selvitä kansainväliset tietovirrat',
        'Palvelun nimestä ei voi päätellä käsittelypaikkaa tai alikäsittelijöitä.',
        'cross_border_transfer',
        'transfer',
        'Sopimusvastaava',
        'Piirrä siirtoketju ja varmista käsittelymaat sekä mahdollinen siirtoperuste.',
      )
  }
  return items
}
export function localResult(idea: Idea, stage: Stage): Result {
  return {
    findings: assess(idea, stage),
    screening: stage === 'screen' ? screenProfile(makeProfile(idea)) : undefined,
    references: [],
    library: 'Julkinen lakikokoelma',
    mode: 'Sääntöpohjainen luonnos',
  }
}
export function publicEvidence(rows: Finding[]) {
  return [...new Set(rows.map((r) => r.source))].map((id) => ({ id, ...sources[id] }))
}
