import { useEffect, useState } from 'react'
import { Check, Circle, LoaderCircle } from 'lucide-react'
import {
  estimatedEuros,
  phases,
  type LiveProgress,
  type RunTiming,
  type Usage,
} from '../src/assessment-events'

const labels = {
  intake: 'Annettujen tietojen tarkistus',
  sources: 'Lähteiden haku',
  analysis: 'AI-arvion laatiminen',
  verify: 'Vastauksen ja lakiviitteen tarkistus',
}
const seconds = new Intl.NumberFormat('fi-FI', { maximumFractionDigits: 1 })
export function formatDuration(ms: number) {
  if (ms < 1) return 'alle 1 ms'
  if (ms < 1000) return Math.round(ms) + ' ms'
  if (ms < 59950) return seconds.format(ms / 1000) + ' s'
  const wholeSeconds = Math.round(ms / 1000)
  return Math.floor(wholeSeconds / 60) + ' min ' + (wholeSeconds % 60) + ' s'
}
export function CompletedSteps({
  ai,
  timing,
  manualMinutes,
  onManualMinutes,
}: {
  ai: boolean
  timing?: RunTiming
  manualMinutes: string
  onManualMinutes: (value: string) => void
}) {
  const minutes = Number(manualMinutes.replace(',', '.'))
  const valid = /^\d+(?:[.,]\d+)?$/.test(manualMinutes) && minutes > 0 && Number.isFinite(minutes)
  const difference = valid && timing ? Math.round(minutes * 60000 - timing.totalMs) : undefined
  return (
    <details className="finished-steps">
      <summary>
        {ai ? 'Arvion työvaiheet valmistuivat' : 'Sääntöarvion kesto'}
        {timing && (
          <>
            {' '}
            · <strong>{formatDuration(timing.totalMs)}</strong>
          </>
        )}
      </summary>
      {ai && (
        <ol>
          {phases.map((phase) => (
            <li key={phase}>
              <span>{labels[phase]}</span>
              <b>
                {timing?.phaseMs[phase] === undefined ? '—' : formatDuration(timing.phaseMs[phase])}
              </b>
            </li>
          ))}
        </ol>
      )}
      {timing?.phaseMs.queued !== undefined && (
        <p>Jonossa {formatDuration(timing.phaseMs.queued)} (mukana kokonaisajassa).</p>
      )}
      {timing && (
        <div className="time-comparison">
          <label>
            Oma arvio saman luonnoksen laatimisesta käsin (min)
            <input
              type="text"
              inputMode="decimal"
              maxLength={9}
              value={manualMinutes}
              onChange={(e) => onManualMinutes(e.target.value)}
            />
          </label>
          <p className="meta">
            Vertailu koskee luonnoksen laatimista. Lomakkeen täyttö ja ihmisen tarkistus jäävät
            vertailun ulkopuolelle.
          </p>
          {manualMinutes && !valid && <p>Anna positiivinen minuuttimäärä.</p>}
          {difference !== undefined && (
            <p className="time-difference">
              {difference > 0
                ? 'Arvioitu ajansäästö · ' + formatDuration(difference)
                : difference < 0
                  ? 'Avustajan ajo kesti pidempään · ' + formatDuration(-difference)
                  : 'Ajo ja oma arviosi olivat yhtä pitkät.'}
            </p>
          )}
        </div>
      )}
    </details>
  )
}
export function progressMessage(phase: LiveProgress['phase']) {
  return phase === 'sending'
    ? 'Lähetetään arviointipyyntöä'
    : phase === 'queued'
      ? 'Arvio on jonossa ja käynnistyy automaattisesti'
      : labels[phase]
}
export function RunStatus({ progress }: { progress: LiveProgress }) {
  const { phase, timing, receivedAt } = progress
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    const ticker = window.setInterval(() => setNow(performance.now()), 200)
    return () => window.clearInterval(ticker)
  }, [])
  const sinceEvent = Math.max(0, now - receivedAt)
  const total = (timing?.totalMs ?? 0) + sinceEvent
  const current = phases.findIndex((p) => p === phase)
  const message = progressMessage(phase)
  return (
    <section className="run-status" aria-label="Arvioinnin eteneminen">
      <p role="status" aria-live="polite">
        <LoaderCircle aria-hidden="true" className="spin" size={17} />
        {message}
      </p>
      <div className="live-total">
        {phase === 'sending' ? 'Lähetystä odotettu' : 'Palvelimella kulunut aika'}{' '}
        <b>{formatDuration(total)}</b>
      </div>
      <ol>
        {phases.map((item, i) => {
          const measured = timing?.phaseMs[item]
          const duration = item === phase ? (measured ?? 0) + sinceEvent : measured
          const Icon = i < current ? Check : i === current ? LoaderCircle : Circle
          return (
            <li
              key={item}
              data-state={i < current ? 'done' : i === current ? 'active' : 'pending'}
              aria-current={i === current ? 'step' : undefined}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{labels[item]}</span>
              {duration !== undefined && (
                <b className="phase-duration">{formatDuration(duration)}</b>
              )}
              <span className="sr-only">
                {i < current ? ', valmis' : i === current ? ', käynnissä' : ', odottaa'}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
const numbers = new Intl.NumberFormat('fi-FI')
const euros = new Intl.NumberFormat('fi-FI', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 5,
  maximumFractionDigits: 7,
})
export function UsageSummary({ usage }: { usage?: Usage }) {
  if (!usage) return <p className="meta">Tokenimäärää ja hinta-arviota ei saatu.</p>
  return (
    <div className="usage-summary">
      <p>
        <b>{numbers.format(usage.input + usage.output)} tokenia</b> · Hinta-arvio{' '}
        <b>{euros.format(estimatedEuros(usage))}</b>
      </p>
      <details>
        <summary>Tokenit ja laskentaperuste</summary>
        <p>
          Syöte {numbers.format(usage.input)} tokenia · Vastaus {numbers.format(usage.output)}{' '}
          tokenia
        </p>
        <p>
          Miljoonan tokenin hinta on syötteelle 0,11 € ja vastaukselle 0,55 €. Arvio sisältää kaikki
          tämän arvion mallikutsut.
        </p>
      </details>
    </div>
  )
}
