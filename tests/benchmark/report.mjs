import { stat, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fixture, jsonLines, keyed, score } from './score.mjs'

export async function loadRun(path, cases) {
  if (!(await stat(path)).isDirectory()) return jsonLines(path)
  const rows = []
  for (const { id } of cases) {
    try {
      rows.push(JSON.parse(await readFile(join(path, id + '.json'), 'utf8')))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  return rows
}

export function benchmarkReport(cases, reference, runs, annotations) {
  const transcripts = keyed(runs)
  const coded = keyed(annotations)
  const inputs = keyed(cases)
  for (const row of runs) {
    if (!inputs.has(row.id)) throw Error('Tuntematon mallitulos ' + row.id)
  }
  for (const row of annotations) {
    if (!Array.isArray(row.labels) || !transcripts.get(row.id)?.ai) {
      throw Error('Luokitukselta puuttuu malliteksti tai luokat: ' + row.id)
    }
  }
  const cards = runs.filter((r) => r.actual && r.ai).map((r) => ({ id: r.id, ...r.actual }))
  const structured = score(reference, cards, true)
  const narrative = score(reference, annotations)
  function stages(stage) {
    const selected = cases.filter((c) => !stage || c.stage === stage)
    const ids = new Set(selected.map((c) => c.id))
    const targets = reference.filter((r) => ids.has(r.id))
    const rows = runs.filter((r) => ids.has(r.id))
    const times = rows
      .filter((r) => r.ai)
      .map((r) => r.elapsedMs)
      .sort((a, b) => a - b)
    const midpoint = Math.floor(times.length / 2)
    return {
      count: selected.length,
      completed: times.length,
      structuredExact: score(
        targets,
        cards.filter((r) => ids.has(r.id)),
        true,
      ).exact,
      narrativeExact: score(
        targets,
        annotations.filter((r) => ids.has(r.id)),
      ).exact,
      meanMs: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
      medianMs: times.length
        ? (times[midpoint] + times[Math.floor((times.length - 1) / 2)]) / 2
        : null,
      p95Ms: times[Math.ceil(times.length * 0.95) - 1] ?? null,
      maxMs: times.at(-1) ?? null,
    }
  }
  const withUsage = runs.filter((r) => r.ai?.usage)
  const input = withUsage.reduce((n, r) => n + r.ai.usage.input, 0)
  const output = withUsage.reduce((n, r) => n + r.ai.usage.output, 0)
  return {
    structured,
    narrative,
    completed: runs.filter((r) => r.ai).length,
    annotated: coded.size,
    withCitation: runs.filter((r) => r.ai && r.citations?.length).length,
    usage: {
      cases: withUsage.length,
      input,
      output,
      estimatedEur: (input * 0.11 + output * 0.55) / 1e6,
    },
    stages: Object.fromEntries(['intake', 'screen', 'risk'].map((k) => [k, stages(k)])),
    total: stages(),
  }
}

export async function reportFromFiles(path, annotationFile) {
  const cases = jsonLines(fixture('cases.jsonl'))
  return benchmarkReport(
    cases,
    jsonLines(fixture('reference.jsonl')),
    await loadRun(path, cases),
    jsonLines(annotationFile),
  )
}
