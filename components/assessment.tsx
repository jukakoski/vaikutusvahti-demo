import { screeningTitles, type Screening } from '../src/screening'
import { UsageSummary, formatDuration } from './run-status'
import { sources } from '../src/sources'
import { fields, supplied, stages, type Idea, type Stage } from '../src/case'
import { needsAttention, type Finding, type Result } from '../src/review'
export type Review = { role: string; reason: string; time: string }
export type Run = { rev: number; result: Result; review?: Review; manualMinutes?: string }
export type Runs = Partial<Record<Stage, Run>>
export const order = Object.keys(stages) as Stage[]
export function Source({ id }: { id: keyof typeof sources }) {
  const s = sources[id]
  return (
    <a href={s.url} target="_blank" rel="noreferrer">
      {s.title} · {s.section}
    </a>
  )
}
export function ScreeningCard({ outcome }: { outcome: Screening }) {
  return (
    <section
      className={'screening-outcome ' + outcome.level}
      tabIndex={-1}
      aria-label="DPIA-seulonnan tulos"
    >
      <p className="kicker">DPIA-seulonnan tulos</p>
      <h3>{screeningTitles[outcome.level]}</h3>
      {outcome.reasons.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {!!outcome.clarify.length && (
        <p>
          <b>Täsmennettävät tiedot</b> · {outcome.clarify.join(', ')}
        </p>
      )}
      <p>
        <b>Seuraava tehtävä</b> · {outcome.next}
      </p>
      <div className="citation">
        <Source id="dpia" /> ·{' '}
        <a
          href="https://www.edpb.europa.eu/sme/be-compliant/be-compliant_en"
          target="_blank"
          rel="noreferrer"
        >
          Euroopan tietosuojaneuvoston DPIA-kriteerit
        </a>
      </div>
    </section>
  )
}
export function FindingCard({ f, result }: { f: Finding; result: Result }) {
  const refs = result.references.filter((r) => r.source === f.source)
  return (
    <article className="finding">
      <span className={'category ' + (f.kind === 'Lakivaroitus' ? 'warning' : '')}>{f.kind}</span>
      <h4>{f.title}</h4>
      <p>{f.detail}</p>
      <p>
        <b>{f.role}</b> · {f.task}
      </p>
      <div className="citation">
        Lomake ·{' '}
        {[f.relatedField, f.field]
          .filter(Boolean)
          .map((key) => fields.find((x) => x[0] === key)?.[1])
          .join(' ja ')}
        <br />
        <Source id={f.source} />
        {refs.map((r) => (
          <a
            key={r.doc}
            className="ref"
            href={'/api/liite/' + r.doc + '#page=' + r.page}
            target="_blank"
            rel="noreferrer"
          >
            Liite {r.doc}, s. {r.page}
          </a>
        ))}
      </div>
    </article>
  )
}
export function Results({
  result,
  openField,
}: {
  result: Result
  openField: (field: Finding['field']) => void
}) {
  const attention = result.findings.filter(needsAttention)
  const gaps = result.findings.filter(
    (f) => f.kind === 'Puuttuva tieto' && f.id.startsWith('field-'),
  )
  return (
    <>
      <p className="meta">
        {result.mode} · {result.library}
      </p>
      {attention.length > 0 && (
        <section className="attention-list" aria-label="Huomiota vaativat kohdat">
          <h3>Huomiota vaativat kohdat</h3>
          {attention.map((f) => (
            <div key={f.id}>
              <FindingCard f={f} result={result} />
              <button className="secondary" onClick={() => openField(f.field)}>
                Siirry kenttään · {fields.find(([key]) => key === f.field)?.[1]}
              </button>
            </div>
          ))}
        </section>
      )}
      {result.ai && (
        <div className="model-text">
          <h3>AI-avustajan arvio ideasta</h3>
          <p>{result.ai.analysis}</p>
          <p>
            <b>Selvitettävä kysymys</b>
            <br />
            {result.ai.question}
          </p>
          <Source id={result.ai.source} />
          {result.indexed
            ?.filter((h) => h.topic === result.ai?.source)
            .map((h) => (
              <div key={h.id}>
                <a href={h.url} target="_blank" rel="noreferrer">
                  {h.title} · {h.section}
                </a>
              </div>
            ))}
        </div>
      )}
      {result.ai && <UsageSummary usage={result.ai.usage} />}
      {gaps.length > 0 && (
        <section className="required-results">
          <h3>Pakolliset täydennykset ({gaps.length})</h3>
          <p>
            Puuttuva tieto jää arvion ulkopuolelle. Prosessivastaava täydentää seuraavat kentät.
          </p>
          <ul>
            {gaps.map((f) => (
              <li key={f.id}>{f.title}</li>
            ))}
          </ul>
        </section>
      )}
      {!!result.indexed?.length && (
        <details className="retrieved">
          <summary>Lähdehaun osumat ({result.indexed.length})</summary>
          {result.indexed.map((h) => (
            <div key={h.id}>
              <b>{h.kind === 'law' ? 'Laki' : 'Taustaohje'}</b> ·{' '}
              <a href={h.url} target="_blank" rel="noreferrer">
                {h.title} · {h.section}
              </a>
              {h.excerpt && <p>{h.excerpt}</p>}
            </div>
          ))}
        </details>
      )}
      <div className="findings">
        {result.findings
          .filter(
            (f) =>
              !needsAttention(f) &&
              !gaps.includes(f) &&
              !(result.screening && f.id === 'threshold'),
          )
          .map((f) => (
            <FindingCard key={f.id} f={f} result={result} />
          ))}
      </div>
    </>
  )
}
function PrintResult({ result }: { result: Result }) {
  const gaps = result.findings.filter(
    (f) =>
      f.kind === 'Puuttuva tieto' &&
      !needsAttention(f) &&
      !(result.screening && f.id === 'threshold'),
  )
  const followups = result.findings.filter(
    (f) =>
      (f.kind !== 'Puuttuva tieto' || needsAttention(f)) &&
      !(result.screening && f.id === 'threshold'),
  )
  const localRefs = [...new Set(result.references.map((r) => 'Liite ' + r.doc + ', s. ' + r.page))]
  return (
    <div className="print-result">
      {result.screening && <ScreeningCard outcome={result.screening} />}
      <p>
        {result.mode}
        {result.timing && <> · Kesto {formatDuration(result.timing.totalMs)}</>}
      </p>
      {result.ai && (
        <>
          <h3>AI-avustajan arvio</h3>
          <UsageSummary usage={result.ai.usage} />
          <p>
            {result.ai.analysis} <Source id={result.ai.source} />
          </p>
          <p>
            <b>Avoin kysymys</b> · {result.ai.question}
          </p>
        </>
      )}
      {gaps.length > 0 && (
        <p>
          <b>Täydennettävät tiedot</b> · {gaps.map((f) => f.title).join(', ')}. <b>Vastuu</b> ·
          Prosessivastaava.
        </p>
      )}
      <ul>
        {followups.map((f) => (
          <li key={f.id}>
            <b>
              {f.kind} · {f.title}.
            </b>{' '}
            {needsAttention(f) && f.detail + ' '}
            {f.role} · {f.task} <Source id={f.source} />
          </li>
        ))}
      </ul>
      {localRefs.length > 0 && (
        <p>
          <b>Paikalliset taustaviitteet</b> · {localRefs.join(' / ')}
        </p>
      )}
    </div>
  )
}
export function PrintSummary({ idea, runs, rev }: { idea: Idea; runs: Runs; rev: number }) {
  const checked = order.filter((s) => runs[s]?.rev === rev && runs[s]?.review)
  return (
    <section className="print-only">
      <p>Vaikutusvahti · Epävirallinen harjoitusdemo</p>
      <h1>Tarkistetun idean yhteenveto</h1>
      <h2>{idea.service_name || 'Nimetön idea'}</h2>
      <p>
        Tarkistettuja vaiheita {checked.length} / 3. Päätös käsittelystä kuuluu rekisterinpitäjälle.
      </p>
      <p>
        Arvio koskee annettuja tietoja. Pakollisia lähtötietoja puuttuu{' '}
        {fields.filter(([key]) => !supplied(idea[key])).length} / {fields.length}.
      </p>
      <h2>Lähtötiedot</h2>
      <dl>
        {fields.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>
              {typeof idea[key] === 'boolean'
                ? idea[key]
                  ? 'Kyllä'
                  : 'Ei'
                : Array.isArray(idea[key])
                  ? (idea[key] as string[]).join(' · ') || 'Tyhjä lista'
                  : idea[key] || 'Ei annettu'}
            </dd>
          </div>
        ))}
      </dl>
      {order.map((s) => {
        const run = runs[s]
        return (
          <section key={s}>
            <h2>{stages[s].title}</h2>
            {run?.rev === rev && run.review ? (
              <>
                <p>
                  <b>Tarkistanut</b> {run.review.role} ·{' '}
                  {new Date(run.review.time).toLocaleString('fi-FI')}
                </p>
                <p>
                  <b>Perustelu ja jatkotoimi</b> · {run.review.reason}
                </p>
                <PrintResult result={run.result} />
              </>
            ) : (
              <p>
                {run && run.rev !== rev
                  ? 'Arvio vanhentunut.'
                  : 'Nykyistä vaihetta ei ole tarkistettu.'}
              </p>
            )}
          </section>
        )
      })}
    </section>
  )
}
