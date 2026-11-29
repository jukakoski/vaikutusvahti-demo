import type { Idea } from './case.ts'

const workshop: Idea = {
  case_id: 'PAJA-17',
  service_name: 'Keramiikkapajan paikkavaihto',
  purpose:
    'Ehdottaa jonossa olevalle varaajalle vapaata kurssipaikkaa. Ohjaaja tarkistaa ehdotuksen, ja varaaja voi kieltäytyä.',
  users: ['Kurssiohjaaja'],
  data_subjects: ['Täysi-ikäiset kurssilaiset'],
  personal_data: ['Vaihtuva varausnumero', 'Toivottu viikonpäivä'],
  special_categories: false,
  automated_decision_making: false,
  human_review: true,
  data_sources: ['Ilmoittautumislomake'],
  recipients: ['Vuoron ohjaaja'],
  retention: 'Ehdotus poistuu 48 tunnissa. Ohjaaja tarkistaa poiston koerivillä.',
  model_service: 'Järjestäjän omalla laitteella toimiva ehdotin',
  training_use: false,
  cross_border_transfer: 'Ei siirtoja ETA:n ulkopuolelle suunnitelmassa.',
  scale: 'Noin 24 varaajaa kaudessa',
  vulnerable_data_subjects: false,
  open_questions: ['Miten ohjaaja huomaa toistuvasti sivuun jäävät varaajat?'],
}
export const examples: Idea[] = [
  workshop,
  {
    case_id: 'VUORO-42',
    service_name: 'Vuoron tunnetulkki',
    purpose:
      'Päättelee työntekijän tunteita kameran kasvokuvasta työpaikalla työn tuottavuuden mittaamiseksi.',
    users: ['Työnjohtaja'],
    data_subjects: ['Työntekijät'],
    personal_data: ['Kasvojen liikkeet', 'Arvio tunnetilasta'],
    data_sources: ['Työpisteen kamera'],
    recipients: ['Vuoropäällikkö'],
    automated_decision_making: false,
    human_review: true,
    scale: 'Kolme kuvitteellista varastoa',
    training_use: false,
  },
  {
    case_id: 'TUKI-08',
    service_name: 'Avustushakemusten automaattiratkaisu',
    purpose:
      'Kunnan malli hylkää hakijan liikkumisavustuksen hakemuksen ilman virkailijan käsittelyä. Ratkaisu päättää asian.',
    users: ['Kunnan avustusyksikkö'],
    data_subjects: ['Avustuksen hakijat'],
    personal_data: ['Hakemuksen perustelu', 'Tuloluokka'],
    automated_decision_making: true,
    human_review: false,
    vulnerable_data_subjects: true,
    data_sources: ['Hakemuslomake'],
    recipients: ['Hakija', 'Avustusyksikkö'],
    scale: 'Arviolta 800 päätöstä vuodessa',
    open_questions: ['Miten hakija saa asiansa ihmisen käsittelyyn?'],
  },
]
