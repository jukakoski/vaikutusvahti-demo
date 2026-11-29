// Public summaries written for this demo. The keys are also the model's citation allowlist.
const gdpr =
  'https://publications.europa.eu/resource/cellar/5f2552c2-cc45-11e6-ad7c-01aa75ed71a1.0016.03/DOC_2'
const article = (section: string, text: string) => ({
  title: 'GDPR',
  section,
  text,
  url: gdpr + '#art_' + parseInt(section),
})
export const sources = {
  basis: article(
    '5(1)(a–c), 6(1) art.',
    'Yksilöi tarkoitus, käsittelyperuste ja tarkoitukseen tarvittavat tiedot.',
  ),
  retention: article(
    '5(1)(e) art.',
    'Rajoita tunnistettavassa muodossa säilyttämisen kestoa käyttötarkoituksen mukaan.',
  ),
  sensitive: article(
    '9(1–2) art.',
    'Erityisiin henkilötietoryhmiin sovelletaan käsittelykieltoa ja artiklassa säädettyjä poikkeuksia.',
  ),
  automated: article(
    '22(1–4) art.',
    'Selvitä yksinomaan automaattisen, oikeusvaikutuksia tuottavan tai yhtä merkittävän ratkaisun edellytykset, poikkeukset ja suojatoimet.',
  ),
  transparency: article(
    '12(1–2) art.',
    'Anna tiedot ymmärrettävästi ja auta rekisteröityä käyttämään oikeuksiaan. Huomioi erityisesti lapselle suunnatun viestinnän selkeys.',
  ),
  dpia: article(
    '35(1), 35(3), 35(7) art.',
    'Todennäköisesti korkean riskin käsittely edellyttää vaikutustenarviointia etukäteen. Laajamittainen erityisten tietojen käsittely kuuluu nimenomaisiin tilanteisiin.',
  ),
  measures: article(
    '32(1)(b, d), 35(7)(c–d) art.',
    'Arvioi haitta henkilölle ja testaa suunniteltujen teknisten ja organisatoristen suojatoimien tehokkuus.',
  ),
  residual: article(
    '36(1) art.',
    'Arvioi ennakkokuulemisen tarve, jos korkea riski jää suojatoimista huolimatta.',
  ),
  transfer: article(
    '44–46 art.',
    'Tunnista vastaanottajat, mahdolliset kolmansiin maihin siirrot ja sovellettava siirtoperuste.',
  ),
  purpose: article(
    '5(1)(b), 6(4) art.',
    'Mallin koulutuksen käyttötarkoitus ja myöhemmän käsittelyn peruste on selvitettävä erikseen.',
  ),
  emotion: {
    title: 'EU:n tekoälysäädös',
    section: '3(39), 5(1)(f) art.',
    url: 'https://publications.europa.eu/resource/cellar/b1730fb2-8f1c-11f1-9262-01aa75ed71a1.0010.02/DOC_1#art_5',
    text: 'Biometrisiin tietoihin perustuva tunteiden päättely työpaikalla tai oppilaitoksessa kuuluu kiellon piiriin, lukuun ottamatta lääketieteellistä tai turvallisuuteen liittyvää tarkoitusta.',
  },
  employees: {
    title: 'Työelämän tietosuojalaki',
    section: '759/2004, 3 §',
    url: 'https://www.finlex.fi/fi/lainsaadanto/2004/759#chp_2__sec_3',
    text: 'Työnantaja saa käsitellä vain työsuhteen kannalta välittömästi tarpeellisia työntekijän henkilötietoja.',
  },
  admin: {
    title: 'Hallintolaki',
    section: '434/2003, 53 e–f §',
    url: 'https://www.finlex.fi/fi/lainsaadanto/2003/434#part_2__chp_8b__sec_53e',
    text: 'Viranomaisen automaattisen ratkaisun edellytykset ja oikeussuoja on selvitettävä. Tapauskohtainen harkinta vaatii erillisen tarkastelun.',
  },
  care: {
    title: 'Asiakastietolaki',
    section: '703/2023, 9–10 §',
    url: 'https://www.finlex.fi/fi/lainsaadanto/2023/703#part_1__chp_2__sec_9',
    text: 'Rajaa asiakastiedon käyttö työtehtävän perusteella ja selvitä käytön sekä luovutusten seuranta.',
  },
} as const
export type SourceId = keyof typeof sources
