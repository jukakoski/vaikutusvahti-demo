import type { Stage } from './case.ts'
import type { Result } from './review.ts'

export function stageNotice(stage: Stage, result: Result) {
  const { findings, screening } = result
  const legal = findings.some((f) => f.kind === 'Lakivaroitus')
  const gaps = findings.filter(
    (f) => f.kind === 'Puuttuva tieto' && f.id.startsWith('field-'),
  ).length
  const issues: string[] = []
  if (stage === 'screen' && screening?.level === 'strong')
    issues.push('Selvät viitteet DPIA:n tarpeesta')
  if (legal) issues.push('Lakivaroitus')
  if (findings.some((f) => f.kind === 'Ristiriita')) issues.push('Ristiriita lähtötiedoissa')
  else if (findings.some((f) => f.id === 'support-check')) issues.push('Tarkista tuen tarve')
  else if (findings.some((f) => f.id === 'vulnerable-group' || f.id === 'support-protection'))
    issues.push('Haavoittuva ryhmä')
  if (stage === 'intake' && gaps)
    issues.push(gaps === 1 ? '1 pakollinen tieto puuttuu' : gaps + ' pakollista tietoa puuttuu')
  if (stage === 'screen' && screening?.level === 'insufficient') issues.push('DPIA-tarve avoin')
  if (!issues.length && findings.some((f) => f.kind === 'Mahdollinen riski'))
    issues.push('Mahdollinen riski')
  if (
    !issues.length &&
    findings.some(
      (f) =>
        f.kind === 'Puuttuva tieto' ||
        f.id.startsWith('field-') ||
        f.id === 'open' ||
        f.id === 'transfer',
    )
  )
    issues.push('Täsmennettävää')
  if (!issues.length && stage === 'risk' && !findings.some((f) => f.id !== 'residual'))
    issues.push('Riskit täsmennettävä')
  return issues.length
    ? { warning: true, label: issues.join(' · ') }
    : { warning: false, label: 'Ei tunnistettuja varoituksia' }
}
