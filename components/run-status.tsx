import { Check, Circle, LoaderCircle } from 'lucide-react'
import { estimatedEuros, phases, type Progress, type Usage } from '../src/assessment-events'

const labels = {
  intake: 'Annettujen tietojen tarkistus',
  sources: 'Lähteiden haku',
  analysis: 'AI-arvion laatiminen',
  verify: 'Vastauksen ja lakiviitteen tarkistus',
}
export function CompletedSteps() {
  return (
    <details className="finished-steps">
      <summary>Arvion työvaiheet valmistuivat</summary>
      <ol>
        {phases.map((phase) => (
          <li key={phase}>{labels[phase]}</li>
        ))}
      </ol>
    </details>
  )
}
export function RunStatus({ phase }: { phase: Progress }) {
  const current = phases.findIndex((p) => p === phase)
  const message =
    phase === 'sending'
      ? 'Lähetetään arviointipyyntöä'
      : phase === 'queued'
        ? 'Arvio on jonossa ja käynnistyy automaattisesti'
        : labels[phase]
  return (
    <section className="run-status" aria-label="Arvioinnin eteneminen">
      <p role="status" aria-live="polite">
        <LoaderCircle aria-hidden="true" className="spin" size={17} />
        {message}
      </p>
      <ol>
        {phases.map((item, i) => {
          const Icon = i < current ? Check : i === current ? LoaderCircle : Circle
          return (
            <li
              key={item}
              data-state={i < current ? 'done' : i === current ? 'active' : 'pending'}
              aria-current={i === current ? 'step' : undefined}
            >
              <Icon size={15} aria-hidden="true" />
              {labels[item]}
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
