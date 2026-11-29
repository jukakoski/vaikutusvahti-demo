import type { Usage } from './assessment-events.ts'
import { fields, supplied, type Idea, type Key, type Stage } from './case.ts'
import { sources, type SourceId } from './sources.ts'

export type Kind = 'Lakivaroitus' | 'Mahdollinen riski' | 'Puuttuva tieto' | 'Tarkistettava'
export type Finding = {
  id: string
  kind: Kind
  title: string
  detail: string
  field: Key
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
  ai?: ModelReview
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
export function assess(idea: Idea, stage: Stage): Finding[] {
  const s = signals(idea),
    items = warnings(idea)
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
    const drivers = [
      idea.special_categories === true ? 'erityiset henkilötietoryhmät' : '',
      idea.vulnerable_data_subjects === true ? 'haavoittuvat rekisteröidyt' : '',
      idea.automated_decision_making === true ? 'automaatio yksilöpäätöksissä' : '',
    ].filter(Boolean)
    const unknown = (
      [
        'special_categories',
        'vulnerable_data_subjects',
        'automated_decision_making',
        'scale',
        'purpose',
        'personal_data',
      ] as Key[]
    ).filter((k) => !supplied(idea[k]))
    add(
      'threshold',
      drivers.length ? 'Mahdollinen riski' : unknown.length ? 'Puuttuva tieto' : 'Tarkistettava',
      drivers.length
        ? 'Korkean riskin kynnys on arvioitava'
        : unknown.length
          ? 'Seulonnan lähtötiedot ovat puutteelliset'
          : 'Perustele seulonta kuvatulla laajuudella',
      drivers.length
        ? 'Arviointia puoltavat ' +
            drivers.join(', ') +
            '. Tarkista laajuus, yhteisvaikutus ja 35(3) artiklan tilanteet.'
        : unknown.length
          ? 'Arviointikynnyksen perusteleminen edellyttää lisää tietoa.'
          : 'Ilmoitetuista valinnoista ei noussut näitä riskitekijöitä. Vertaa todellista laajuutta, seurantaa ja henkilölle aiheutuvaa haittaa ennen ratkaisua.',
      'scale',
      'dpia',
      'Rekisterinpitäjä',
      'Kirjaa perusteltu ratkaisu DPIA:n tarpeesta ja pyydä tietosuojavastaavan neuvo.',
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
    references: [],
    library: 'Julkinen lakikokoelma',
    mode: 'Sääntöpohjainen luonnos',
  }
}
export function publicEvidence(rows: Finding[]) {
  return [...new Set(rows.map((r) => r.source))].map((id) => ({ id, ...sources[id] }))
}
