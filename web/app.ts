import { inspect, recordReview, type CaseId, type FieldId, type actions } from '../src/review.ts'

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) throw new Error('Näkymän osa puuttuu.')
  return found as T
}
const cases = element<HTMLSelectElement>('case')
const action = element<HTMLSelectElement>('action')
const reason = element<HTMLTextAreaElement>('reason')
const suggest = element<HTMLButtonElement>('suggest')
const events: object[] = []
let caseId: CaseId = 'open'
let localModel = false
let revision = 0
function node(tag: string, text: string, cls = '') {
  const item = document.createElement(tag)
  item.textContent = text
  if (cls) item.className = cls
  return item
}
function log(message: string, data: object) {
  const at = new Date()
  events.push({ ...data, message, at: at.toISOString() })
  element('audit').prepend(node('li', at.toLocaleTimeString('fi-FI') + ' · ' + message))
}
function showQuestions(ids?: FieldId[]) {
  const gaps = inspect(caseId).filter((f) => f.status !== 'documented')
  const ordered = ids
    ? ids.map((id) => gaps.find((f) => f.id === id)).filter((f) => f !== undefined)
    : gaps
  element('questions').replaceChildren(...ordered.map((f) => node('li', f.question)))
  element('method').textContent = gaps.length
    ? ids
      ? 'Mallin priorisoima järjestys. Kysymykset perustuvat aineistossa näkyviin puutteisiin.'
      : 'Sääntöpohjainen ehdotus avoimista kohdista.'
    : 'Jokaisessa kohdassa on lähdemerkintä. Asiantuntija arvioi sisällön riittävyyden.'
}
function render() {
  revision++
  caseId = cases.value as CaseId
  const findings = inspect(caseId)
  const covered = findings.filter((f) => f.status === 'documented').length
  element('count').textContent = covered + ' / ' + findings.length
  const details = findings.map((f) => {
    const box = document.createElement('details')
    box.className = 'finding'
    box.open = f.status !== 'documented'
    const head = node('summary', f.title + ' ')
    const labels = { missing: 'Puuttuu', uncertain: 'Epävarma', documented: 'Kuvattu' }
    head.append(node('span', labels[f.status], 'status ' + f.status))
    box.append(head, node('p', f.text), node('p', f.source + ' · GDPR ' + f.article, 'source'))
    if (f.status !== 'documented') box.append(node('p', f.question, 'question'))
    return box
  })
  element('findings').replaceChildren(...details)
  action.options[1].disabled = covered !== findings.length
  action.value = covered === findings.length ? 'forward' : 'clarify'
  reason.value = ''
  element('saved').textContent = ''
  element('suggest-status').textContent = ''
  suggest.hidden = !localModel || covered === findings.length
  suggest.disabled = false
  showQuestions()
  log(
    'Tarkastettu: ' +
      cases.selectedOptions[0].text +
      ' (' +
      covered +
      '/' +
      findings.length +
      ' kuvattu).',
    { type: 'inspection', caseId },
  )
}
cases.addEventListener('change', render)
reason.addEventListener('input', () => {
  element('saved').textContent = ''
})
reason.addEventListener('invalid', () => {
  element('saved').textContent = 'Arvio jäi kirjaamatta. Anna 12–400 merkin perustelu.'
})
element<HTMLFormElement>('review').addEventListener('submit', (e) => {
  e.preventDefault()
  try {
    const decision = recordReview(
      caseId,
      action.value as keyof typeof actions,
      reason.value,
      element<HTMLSelectElement>('role').value,
    )
    log(decision.reviewer + ' · ' + decision.action + ' · ' + decision.reason, {
      type: 'review',
      ...decision,
    })
    element('saved').textContent = 'Arvio kirjattu tapahtumahistoriaan.'
    reason.value = ''
  } catch (err) {
    element('saved').textContent = (err as Error).message
  }
})
suggest.addEventListener('click', async () => {
  const requestRevision = revision
  suggest.disabled = true
  element('suggest-status').textContent = 'Odotetaan mallin vastausta…'
  try {
    const res = await fetch('./api/prioritize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caseId }),
    })
    if (!res.ok) throw new Error()
    const { ids } = await res.json()
    if (requestRevision !== revision) return
    showQuestions(ids)
    element('suggest-status').textContent = 'Priorisointi valmis. Arvioi kysymykset itse.'
    log('Mallin järjestys vastaanotettu.', { type: 'model', caseId, ids })
  } catch {
    if (requestRevision !== revision) return
    showQuestions()
    element('suggest-status').textContent =
      'Mallin järjestystä ei saatu. Näytetään sääntöpohjaiset kysymykset.'
    log('Mallin priorisointi epäonnistui.', { type: 'model-error', caseId })
  } finally {
    if (requestRevision === revision) suggest.disabled = false
  }
})
element('download').addEventListener('click', () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ format: 1, events }, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'vaikutusvahti-harjoitus.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
})
element('mode').textContent = 'Selaimessa toimiva sääntöpohjainen tarkastus.'
render()
if (['127.0.0.1', 'localhost'].includes(location.hostname)) {
  try {
    const status = await fetch('./api/status')
    if (status.ok && status.headers.get('content-type')?.includes('application/json')) {
      localModel = (await status.json()).configured === true
      if (localModel) {
        element('mode').textContent =
          'Paikallinen palvelin voi pyytää mallilta kysymysten järjestystä. Lähetys tapahtuu painikkeesta.'
        suggest.hidden = !inspect(caseId).some((f) => f.status !== 'documented')
      }
    }
  } catch {
    /* Static mode is complete without a server. */
  }
}
