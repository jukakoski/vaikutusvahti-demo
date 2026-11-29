import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const fixture = (name) => new URL(name, import.meta.url)
export function jsonLines(path) {
  return readFileSync(path, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
}
export const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
export const criteria = JSON.parse(readFileSync(fixture('criteria.json'), 'utf8'))
export const targets = {
  'children-conflict': 'child-conflict',
  'children-unset': 'child-missing',
  'support-check': 'support-check',
  'support-unset': 'support-missing',
  decision: 'automated',
  emotion: 'emotion',
  special: 'special',
  'health-conflict': 'health-conflict',
  training: 'training',
  'field-retention': 'retention-missing',
}
export function observed(result) {
  const labels = []
  let evidenceField = null
  for (const f of result.findings) {
    if (f.field === 'vulnerable_data_subjects' && f.relatedField) evidenceField = f.relatedField
    if (f.id === 'vulnerable-group')
      labels.push(f.relatedField ? 'child-protection' : 'group-protection')
    else if (f.id === 'support-protection') labels.push('group-protection')
    else if (Object.hasOwn(targets, f.id)) labels.push(targets[f.id])
  }
  return {
    labels: [...new Set(labels)].sort(),
    evidenceField,
    screening: result.screening?.level ?? null,
  }
}
export const vocabulary = [
  ...new Set([...Object.values(targets), 'child-protection', 'group-protection']),
]
export function keyed(rows) {
  const index = new Map()
  for (const row of rows) {
    if (!row.id || index.has(row.id)) throw Error('Puuttuva tai toistuva tapaustunnus: ' + row.id)
    index.set(row.id, row)
  }
  return index
}
// Two-sided Wilson score interval, z for 95%, including boundaries at zero and one.
export function wilson(hits, total) {
  if (!total) return [null, null]
  const z = 1.959963984540054,
    p = hits / total,
    d = 1 + (z * z) / total
  const center = (p + (z * z) / (2 * total)) / d,
    half = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / d
  return [Math.max(0, center - half), Math.min(1, center + half)]
}
export function score(reference, observedRows, structured = false) {
  const expected = keyed(reference),
    outputs = keyed(observedRows)
  for (const id of outputs.keys()) if (!expected.has(id)) throw Error('Tuntematon tapaus ' + id)
  const perLabel = Object.fromEntries(vocabulary.map((k) => [k, { tp: 0, fp: 0, fn: 0 }]))
  let complete = 0,
    exact = 0,
    criticalMisses = 0
  const cases = []
  for (const [id, ref] of expected) {
    const out = outputs.get(id),
      ok = Array.isArray(out?.labels)
    for (const list of [ref.labels, ...(ok ? [out.labels] : [])]) {
      if (
        !Array.isArray(list) ||
        list.some((l) => !vocabulary.includes(l)) ||
        new Set(list).size !== list.length
      )
        throw Error('Virheelliset luokat: ' + id)
    }
    if (ok) complete++
    const predicted = out?.labels ?? []
    const missing = ref.labels.filter((l) => !predicted.includes(l))
    const extra = predicted.filter((l) => !ref.labels.includes(l))
    for (const label of ref.labels) perLabel[label][missing.includes(label) ? 'fn' : 'tp']++
    for (const label of extra) perLabel[label].fp++
    criticalMisses += missing.filter((l) => criteria.criticalLabels.includes(l)).length
    const match =
      ok &&
      !missing.length &&
      !extra.length &&
      (!structured ||
        ((out.screening ?? null) === ref.screening &&
          (out.evidenceField ?? null) === ref.evidenceField))
    if (match) exact++
    cases.push({ id, match, missing, extra, complete: ok })
  }
  const total = reference.length,
    interval = wilson(exact, total)
  const totals = Object.values(perLabel).reduce(
    (a, b) => ({ tp: a.tp + b.tp, fp: a.fp + b.fp, fn: a.fn + b.fn }),
    { tp: 0, fp: 0, fn: 0 },
  )
  const { tp, fp, fn } = totals
  return {
    total,
    complete,
    exact,
    interval,
    criticalMisses,
    perLabel,
    precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp + fn ? tp / (tp + fn) : null,
    passed:
      total === criteria.cases &&
      complete / total >= criteria.minimumCoverage &&
      interval[0] >= criteria.minimumExactLowerBound &&
      criticalMisses <= criteria.maximumCriticalMisses,
    cases,
  }
}
