'use client'
import { useRef, useState, type ChangeEvent } from 'react'
import {
  Printer,
  FilePlus2,
  Upload,
  ClipboardList,
  Scale,
  Shield,
  Check,
  ScanText,
  AlertTriangle,
  BookOpen,
  RefreshCw,
} from 'lucide-react'
import {
  fields,
  limit,
  parseIdea,
  stages,
  supplied,
  type Idea,
  type Key,
  type Stage,
} from '../src/case'
import DemoHeader from './demo-header'
import WorkspaceTour from './workspace-tour'
import { examples } from '../src/examples'
import { localResult, warnings, type Result } from '../src/review'
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs'
import { stageNotice } from '../src/stage-notice'
import { makeProfile } from '../src/profile'
import { readAssessment, streamType, type LiveProgress } from '../src/assessment-events'
import { CompletedSteps, RunStatus, formatDuration, progressMessage } from './run-status'
import { WorkspacePanels } from './ui/resizable'
import type { MobilePane } from './ui/mobile-workspace'
import Editor from './editor'
import {
  Results,
  ScreeningCard,
  PrintSummary,
  Source,
  order,
  type Run,
  type Runs,
} from './assessment'

const pages = process.env.NEXT_PUBLIC_EDITION === 'pages'
const hosted = process.env.NEXT_PUBLIC_EDITION === 'hosted'
const actionsUrl = 'https://github.com/jukakoski/vaikutusvahti-demo/actions/'
const releaseRun = process.env.NEXT_PUBLIC_RELEASE_RUN
const releaseUrl =
  actionsUrl +
  (releaseRun && /^\d+$/.test(releaseRun) ? 'runs/' + releaseRun : 'workflows/verify.yml')
const shortStageTitles = { intake: 'Lähtötiedot', screen: 'DPIA-seulonta', risk: 'Riskit' }
const reasonError = 'Kirjoita vähintään 12 merkin perustelu ja jatkotoimi.'
const icons = { intake: ClipboardList, screen: Scale, risk: Shield }
function status(r: Run | undefined, rev: number) {
  if (!r) return 'Aloittamatta'
  if (r.rev !== rev) return 'Arvio vanhentunut'
  if (r.review) return r.result.ai ? 'AI-arvio tarkistettu' : 'Sääntöarvio tarkistettu'
  return r.result.ai ? 'AI-arvio tehty' : 'Sääntöarvio tehty'
}
export default function Workspace() {
  const [idea, setIdea] = useState<Idea>(examples[0]),
    [stage, setStage] = useState<Stage>('intake'),
    [selection, select] = useState('0')
  const [mobileView, setMobileView] = useState<MobilePane>('form')
  function changeStage(next: Stage, view: MobilePane = next === 'intake' ? 'form' : 'results') {
    setStage(next)
    setMobileView(view)
  }
  const [rev, setRev] = useState(0),
    version = useRef(0),
    file = useRef<HTMLInputElement>(null),
    importJob = useRef(0)
  const [runs, setRuns] = useState<Runs>({}),
    [busy, setBusy] = useState<Stage | null>(null),
    busyRef = useRef(false)
  const [failed, setFailed] = useState<Partial<Record<Stage, { durationMs: number }>>>({})
  const [progress, setProgress] = useState<LiveProgress | null>(null)
  const [notice, setNotice] = useState(''),
    [errors, setErrors] = useState<Partial<Record<Stage, string>>>({})
  const [reasons, setReasons] = useState<Partial<Record<Stage, string>>>({}),
    [role, setRole] = useState('Tietosuoja-asiantuntija')
  const [history, setHistory] = useState<
    { time: string; revision: number; stage: Stage; role: string; reason: string; mode: string }[]
  >([])
  const blockers = warnings(idea),
    missing = fields.filter(([key]) => !supplied(idea[key])),
    count = fields.length - missing.length
  const printable = order.some((s) => runs[s]?.rev === rev && runs[s]?.review)
  function openField(field: Key) {
    setMobileView('form')
    requestAnimationFrame(() => {
      const candidates = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        `.editor-lock [name="${field}"], .editor-lock [id="${field}"]`,
      )
      const control = Array.from(candidates).find(
        (el) => el.type !== 'radio' || (el as HTMLInputElement).checked,
      )
      if (!control) return
      const group = control.closest('details')
      if (group) group.open = true
      control.scrollIntoView({ block: 'center' })
      control.focus({ preventScroll: true })
    })
  }
  function advance() {
    version.current++
    setRev(version.current)
    setNotice('')
    setErrors({})
    setFailed({})
    setReasons({})
  }
  function replace(value: Idea, key: string) {
    importJob.current++
    advance()
    setIdea(value)
    select(key)
    setRuns({})
    setHistory([])
    changeStage('intake')
  }
  function mayReplace() {
    return (
      !(selection === 'edited' || history.length) ||
      window.confirm('Korvataanko nykyinen tapaus ja sen tarkistukset?')
    )
  }
  function edit(key: Key, value: Idea[Key]) {
    if (busyRef.current) return
    importJob.current++
    advance()
    select('edited')
    setIdea((old) => {
      const next = { ...old, [key]: value }
      if (value === undefined) delete next[key]
      return next
    })
  }
  async function importFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const job = ++importJob.current
    try {
      if (f.size > limit) throw Error('JSON-tiedosto on liian suuri.')
      const content = await f.text()
      let data
      try {
        data = JSON.parse(content.replace(/^\uFEFF/, ''))
      } catch {
        throw Error('Tiedosto ei ole kelvollista JSONia.')
      }
      const parsed = parseIdea(data)
      if (job !== importJob.current || busyRef.current || !mayReplace()) return
      replace(parsed, 'imported')
      setNotice('JSON tuotu. Tarkista lomakkeen tiedot.')
    } catch (error) {
      if (job === importJob.current)
        setNotice(error instanceof Error ? error.message : 'Tuonti epäonnistui.')
    }
  }
  async function run(s: Stage, useAI: boolean) {
    if (busyRef.current) return
    const current = version.current
    importJob.current++
    busyRef.current = true
    const started = performance.now()
    setProgress(useAI ? { phase: 'sending', receivedAt: started } : null)
    setBusy(s)
    setFailed((old) => ({ ...old, [s]: undefined }))
    setErrors((old) => ({ ...old, [s]: '' }))
    setNotice('')
    try {
      let result: Result
      if (pages || (hosted && !useAI)) {
        result = localResult(idea, s)
        result.timing = { totalMs: Math.round(performance.now() - started), phaseMs: {} }
      } else {
        const response = await fetch('/api/assess', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: useAI ? streamType : 'application/json',
          },
          body: JSON.stringify(
            hosted ? { stage: s, profile: makeProfile(idea) } : { idea, stage: s, useAI },
          ),
        })
        if (hosted && response.status === 401) {
          window.location.replace('/kirjaudu')
          return
        }
        const body = await readAssessment(response, (phase, timing) =>
          setProgress({ phase, timing, receivedAt: performance.now() }),
        )
        result = hosted ? { ...body, findings: localResult(idea, s).findings } : body
      }
      if (current === version.current) {
        setRuns((old) => ({ ...old, [s]: { rev: current, result } }))
        setReasons((old) => ({ ...old, [s]: '' }))
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>(
              `[role=tabpanel][data-stage="${s}"] .assessment-panels :is(.screening-outcome,.output)`,
            )
            ?.focus(),
        )
      }
    } catch (e) {
      if (current === version.current) {
        setFailed((old) => ({ ...old, [s]: { durationMs: performance.now() - started } }))
        setErrors((old) => ({ ...old, [s]: e instanceof Error ? e.message : 'Yhteys katkesi.' }))
      }
    } finally {
      setProgress(null)
      busyRef.current = false
      setBusy(null)
    }
  }
  function setManualMinutes(s: Stage, manualMinutes: string) {
    setRuns((old) => {
      const run = old[s]
      return run ? { ...old, [s]: { ...run, manualMinutes } } : old
    })
  }
  function review(s: Stage) {
    const reason = (reasons[s] ?? '').trim()
    if (reason.length < 12) {
      setErrors((old) => ({ ...old, [s]: reasonError }))
      return
    }
    const run = runs[s]
    if (!run || run.rev !== version.current || busyRef.current) return
    const entry = { time: new Date().toISOString(), role, reason }
    setRuns((old) => ({ ...old, [s]: { ...run, review: entry } }))
    setHistory((old) => [{ ...entry, revision: rev, stage: s, mode: run.result.mode }, ...old])
    setErrors((old) => ({ ...old, [s]: '' }))
    setNotice('Ihmisen tarkistus kirjattu. Yhteenvedon voi tulostaa.')
  }
  function exportHistory() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ caseId: idea.case_id, events: history }, null, 2)], {
        type: 'application/json',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'vaikutusvahti-tarkistukset.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const params = { idea, runs, rev }
  const s = stage,
    r = runs[stage],
    stale = r && r.rev !== rev
  return (
    <>
      <div className="screen-only">
        <DemoHeader />
        <main className="wrap">
          <div className="intro">
            <div>
              <p className="kicker">Tietosuojan työpöytä</p>
              <h1>Idean arviointi</h1>
              <p>
                Valmistele vaikutustenarviointia synteettisellä tapauksella. Ihminen päättää
                jatkosta.
              </p>
            </div>
            <div className="intro-actions">
              <WorkspaceTour stage={stage} view={mobileView} onNavigate={changeStage} />
              <button
                className="secondary print"
                disabled={!printable}
                onClick={() => window.print()}
              >
                <Printer size={17} /> Tulosta tarkistettu yhteenveto
              </button>
            </div>
          </div>
          <section className="casebar" aria-label="Tapausvalinta">
            <label htmlFor="sample">
              Harjoitustapaus
              <select
                id="sample"
                disabled={!!busy}
                value={selection}
                onChange={(e) => {
                  if (mayReplace()) replace(examples[Number(e.target.value)], e.target.value)
                }}
              >
                {!['0', '1', '2'].includes(selection) && (
                  <option value={selection}>{idea.service_name || 'Uusi tapaus'}</option>
                )}
                {examples.map((v, i) => (
                  <option key={i} value={i}>
                    {v.service_name}
                  </option>
                ))}
              </select>
            </label>
            <div className="case-actions">
              <button
                className="secondary"
                disabled={!!busy}
                onClick={() => {
                  if (mayReplace()) replace({}, 'new')
                }}
              >
                <FilePlus2 size={17} /> Uusi tapaus
              </button>
              <button className="secondary" disabled={!!busy} onClick={() => file.current?.click()}>
                <Upload size={17} /> Tuo JSON
              </button>
              <input
                hidden
                ref={file}
                type="file"
                disabled={!!busy}
                aria-label="Tuo tapaustiedosto"
                accept=".json,application/json"
                onChange={importFile}
              />
            </div>
          </section>
          {notice && (
            <p role="status" className="message">
              {notice}
            </p>
          )}
          <Tabs className="stage-tabs" value={stage} onValueChange={(v) => changeStage(v as Stage)}>
            <TabsList aria-label="Arviointivaiheet">
              {order.map((s, i) => {
                const r = runs[s],
                  state = status(r, rev),
                  Icon = icons[s],
                  notice =
                    busy !== s && !failed[s] && r?.rev === rev ? stageNotice(s, r.result) : null,
                  checked = notice && !notice.warning && state === 'AI-arvio tarkistettu'
                return (
                  <TabsTrigger value={s} key={s} data-tour-stage={s}>
                    <Icon size={20} />
                    <span>
                      <b>
                        {i + 1}. <span className="stage-long-title">{stages[s].title}</span>
                        <span className="stage-short-title">{shortStageTitles[s]}</span>
                      </b>
                      <small className={checked ? 'checked' : ''}>
                        {busy === s ? (
                          <RefreshCw size={14} aria-hidden="true" />
                        ) : failed[s] ? (
                          <AlertTriangle size={14} aria-hidden="true" />
                        ) : (
                          <i />
                        )}
                        {busy === s
                          ? 'Arvio käynnissä'
                          : failed[s]
                            ? 'Viimeisin arvio epäonnistui'
                            : state}
                      </small>
                      {notice && (
                        <small
                          className={'tab-notice ' + (notice.warning ? 'needs-attention' : 'clear')}
                        >
                          {notice.warning ? (
                            <AlertTriangle size={15} aria-hidden="true" />
                          ) : (
                            <Check size={15} aria-hidden="true" />
                          )}
                          <span className="stage-long-title">{notice.label}</span>
                          <span className="stage-short-title">
                            {notice.warning ? 'Huomioitavaa' : 'Ei varoituksia'}
                          </span>
                        </small>
                      )}
                    </span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
            <TabsContent value={s} data-stage={s} className="workspace-tab">
              <WorkspacePanels
                stage={s}
                mobile={{
                  view: mobileView,
                  onViewChange: setMobileView,
                  assistantLabel: pages ? 'Sääntöavustaja' : 'AI-avustaja',
                  status: busy
                    ? shortStageTitles[busy] +
                      ' · ' +
                      (progress ? progressMessage(progress.phase) : 'Arvio käynnissä')
                    : failed[s]
                      ? 'Arvio epäonnistui'
                      : r
                        ? status(r, rev)
                        : stages[s].action,
                  hasResult: !!r && !stale && !busy && !failed[s],
                  legalWarning: blockers.length > 0,
                }}
                form={
                  <>
                    <h2 className="pane-title">Syötä lähtötiedot</h2>
                    <p className="pane-intro">
                      Täytä idean tiedot tähän. {count} / {fields.length} kenttää annettu.
                    </p>
                    <fieldset
                      className="editor-lock"
                      aria-label="Tapauksen lähtötiedot"
                      disabled={!!busy}
                    >
                      <Editor idea={idea} onChange={edit} />
                    </fieldset>
                  </>
                }
                results={
                  <div key={s}>
                    <h2 className="pane-title">Arvioinnin tulos</h2>
                    <p className="pane-intro">
                      {s === 'intake' ? 'Haastattelun minimidemo' : 'Jatkovaiheen luonnos'} ·{' '}
                      {stages[s].title}
                    </p>
                    {s === 'screen' && !stale && r?.result.screening && (
                      <ScreeningCard outcome={r.result.screening} />
                    )}
                    {blockers.length > 0 && (
                      <aside className="blockers">
                        <AlertTriangle size={21} />
                        <div>
                          <b>Selvitä mahdollinen oikeudellinen este ennen etenemistä</b>
                          {blockers.map((b) => (
                            <p key={b.id}>
                              {b.title} · <Source id={b.source} />
                            </p>
                          ))}
                        </div>
                      </aside>
                    )}

                    {!r && (
                      <p className="empty-result">
                        {busy === s
                          ? 'Arviointi on käynnissä. Tulos ilmestyy tähän.'
                          : 'Käynnistä arvio valitsemalla avustajasta ”' + stages[s].action + '”.'}
                      </p>
                    )}
                    {r && (
                      <section
                        className={'output ' + (stale ? 'old' : '')}
                        aria-label="Vaiheen tulokset"
                        tabIndex={-1}
                      >
                        {stale ? (
                          <p className="message">
                            <RefreshCw size={16} /> Arvio vanhentunut. Aja arvio nykyisillä
                            tiedoilla.
                          </p>
                        ) : (
                          <Results result={r.result} openField={openField} />
                        )}
                      </section>
                    )}
                    {r && !stale && (
                      <section className="human-card">
                        <h3>Ihmisen tarkistus</h3>
                        {r.review ? (
                          <>
                            <p>
                              <b>{r.review.role}</b>
                              <br />
                              {r.review.reason}
                            </p>
                            <p className="meta">
                              Kirjattu {new Date(r.review.time).toLocaleString('fi-FI')}
                            </p>
                          </>
                        ) : (
                          <>
                            <label>
                              Arvioijan rooli
                              <select
                                disabled={!!busy}
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                              >
                                <option>Tietosuoja-asiantuntija</option>
                                <option>Prosessivastaava</option>
                                <option>Rekisterinpitäjän edustaja</option>
                              </select>
                            </label>
                            <label>
                              Perustelu ja jatkotoimi
                              <textarea
                                maxLength={800}
                                disabled={!!busy}
                                value={reasons[s] ?? ''}
                                onChange={(e) =>
                                  setReasons((old) => ({ ...old, [s]: e.target.value }))
                                }
                              />
                            </label>
                            {errors[s] === reasonError && (
                              <p className="error" role="alert">
                                {reasonError}
                              </p>
                            )}
                            <button
                              className="secondary"
                              disabled={!!busy}
                              onClick={() => review(s)}
                            >
                              <Check size={16} /> Kirjaa tarkistus
                            </button>
                          </>
                        )}
                      </section>
                    )}
                  </div>
                }
                assistant={
                  <>
                    <section className="agent-card">
                      <div className="agent-mark">
                        <ScanText size={24} />
                      </div>
                      <p className="kicker">{pages ? 'Sääntöarvio' : 'AI-avustaja'}</p>
                      <h3>{stages[s].role}</h3>
                      <p>
                        {pages
                          ? 'Staattinen demo muodostaa lähteistetyn sääntöluonnoksen selaimessa. AI-avustaja on käytössä palvelinversiossa.'
                          : hosted
                            ? 'AI-avustaja perustelee arvionsa ja näyttää lähteen sekä seuraavan tehtävän.'
                            : 'AI-avustaja tarkistaa idean ja etsii perusteluille lähteet.'}
                      </p>
                      {s === 'intake' && (
                        <>
                          <div className="progress-label">
                            <b>Lomakkeen tiedot</b>
                            <span>{count} / 18</span>
                          </div>
                          <progress max={18} value={count} aria-label="Annetut kentät" />
                          {missing.length > 0 && (
                            <details className="required-list">
                              <summary>Pakollisia tietoja puuttuu ({missing.length})</summary>
                              <p>
                                Voit arvioida jo annetut tiedot. Täydennä nämä kohdat ennen
                                lopullista tarkistusta.
                              </p>
                              <ul>
                                {missing.map(([key, label]) => (
                                  <li key={key}>{label}</li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </>
                      )}
                      <button
                        className="primary"
                        disabled={!!busy || (!pages && count === 0)}
                        onClick={() => run(s, !pages)}
                      >
                        <ScanText size={17} />
                        {busy === s
                          ? 'Arvio käynnissä…'
                          : stages[s].action + (pages ? ' · sääntöarvio' : hosted ? '' : ' · AI')}
                      </button>
                      {!pages && count === 0 && (
                        <p className="meta">Anna vähintään yksi lähtötieto arvioitavaksi.</p>
                      )}
                      {!pages && !hosted && (
                        <button
                          className="text-btn"
                          disabled={!!busy}
                          onClick={() => run(s, false)}
                        >
                          Aja paikallinen sääntöarvio
                        </button>
                      )}
                      {busy && busy !== s && <p>Arviointi käynnissä: {stages[busy].title}</p>}
                      {busy && progress && <RunStatus progress={progress} />}
                      {busy && busy !== s && (
                        <button className="text-btn" onClick={() => changeStage(busy)}>
                          Näytä käynnissä oleva arvio
                        </button>
                      )}
                      {r && !stale && !busy && !failed[s] && (r.result.ai || r.result.timing) && (
                        <CompletedSteps
                          ai={!!r.result.ai}
                          timing={r.result.timing}
                          manualMinutes={r.manualMinutes ?? ''}
                          onManualMinutes={(value) => setManualMinutes(s, value)}
                        />
                      )}
                      {failed[s] && (
                        <p className="meta">
                          Aikaa yritykseen kului {formatDuration(failed[s].durationMs)}.
                        </p>
                      )}
                      {errors[s] && errors[s] !== reasonError && (
                        <p className="error" role="alert">
                          {errors[s]}
                        </p>
                      )}
                    </section>
                    <div className="reference-note">
                      <BookOpen size={17} />
                      <p>
                        {pages
                          ? 'Lähteinä julkiset lakikohdat. Tiedot säilyvät tässä näkymässä sivun sulkemiseen tai päivitykseen asti.'
                          : 'Lähteet näkyvät havaintojen yhteydessä. Käytä ainoastaan kuvitteellisia tietoja. Sivun päivitys tyhjentää tapauksen.'}
                      </p>
                    </div>
                  </>
                }
              />
            </TabsContent>
          </Tabs>
          {history.length > 0 && (
            <details className="history">
              <summary>Tarkistushistoria ({history.length})</summary>
              <ul>
                {history.map((v, i) => (
                  <li key={i}>
                    {new Date(v.time).toLocaleString('fi-FI')} · {stages[v.stage].title} · {v.role}{' '}
                    · {v.reason}
                  </li>
                ))}
              </ul>
              <button className="secondary" onClick={exportHistory}>
                Lataa historia JSON-tiedostona
              </button>
            </details>
          )}
        </main>
        <footer className="wrap">
          Vaikutusvahti ·{' '}
          {pages
            ? 'Julkinen staattinen demo'
            : hosted
              ? 'Verkossa toimiva AI-demo'
              : 'Paikallinen palvelinversio'}
          {' · '}
          <a href={releaseUrl} target="_blank" rel="noreferrer">
            Julkaisun tarkistukset
          </a>
        </footer>
      </div>
      <PrintSummary {...params} />
    </>
  )
}
