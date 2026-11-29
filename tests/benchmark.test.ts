import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, localResult } from '../src/review.ts'
import { fromProfile, makeProfile } from '../src/profile.ts'
import { screenProfile } from '../src/screening.ts'
import { parseIdea } from '../src/case.ts'
import { criteria, fixture, jsonLines, keyed, observed, score, wilson } from './benchmark/score.mjs'

const cases = jsonLines(fixture('cases.jsonl')),
  reference = jsonLines(fixture('reference.jsonl'))
const targets = keyed(reference)

test('Vertailuaineiston 100 tapausta on yksilöity ja jokaisella on perusteltu odote', () => {
  assert.equal(cases.length, criteria.cases)
  assert.equal(keyed(cases).size, 100)
  assert.deepEqual([...targets.keys()].sort(), cases.map((c) => c.id).sort())
  assert.ok(reference.every((row) => row.analysis.length > 20))
})
for (const c of cases)
  test(c.id + ' · ' + c.idea.service_name, () => {
    const idea = parseIdea(c.idea),
      ref = targets.get(c.id),
      profile = makeProfile(idea)
    const labels = {
      labels: ref.labels,
      screening: ref.screening,
      evidenceField: ref.evidenceField,
    }
    assert.deepEqual(observed(localResult(idea, c.stage)), labels, ref.analysis)
    const reconstructed = fromProfile(profile)
    assert.deepEqual(
      observed({
        findings: assess(reconstructed, c.stage, profile),
        screening: c.stage === 'screen' ? screenProfile(profile) : undefined,
      }),
      labels,
    )
  })
test('Laatuportti huomioi väärän hälytyksen, kriittisen ohituksen ja puuttuvan ajon', () => {
  const rows = reference.map((r) => ({ ...r }))
  assert.equal(score(reference, rows, true).passed, true)
  const missed = rows.find((r) => r.labels.includes('child-conflict'))
  missed.labels = []
  const negative = rows.find((r) => r.labels.length === 0 && r.id !== missed.id)
  negative.labels = ['health-conflict']
  const result = score(reference, rows.slice(0, 99), true)
  assert.equal(result.complete, 99)
  assert.ok(result.criticalMisses >= 1)
  assert.equal(result.perLabel['health-conflict'].fp, 1)
  assert.equal(result.passed, false)
  assert.ok(Math.abs(wilson(100, 100)[0]! - 0.963) < 0.001)
})

test('Raportti laskee käyttäjälle näytetyn AI-tekstin erillään lomakkeen havainnoista', async () => {
  const { benchmarkReport } = await import('./benchmark/report.mjs')
  const ref = [{ id: 'a', labels: ['support-check'], screening: null, evidenceField: null }]
  const rows = [
    {
      id: 'a',
      ai: { usage: { input: 50, output: 10 } },
      actual: ref[0],
      elapsedMs: 190,
      citations: ['lähde'],
    },
  ]
  const cases = [{ id: 'a', stage: 'intake' }]
  const result = benchmarkReport(cases, ref, rows, [{ id: 'a', labels: [] }])
  assert.equal(result.structured.exact, 1)
  assert.equal(result.narrative.exact, 0)
  assert.equal(result.narrative.criticalMisses, 1)
  assert.equal(result.total.p95Ms, 190)
  assert.equal(result.usage.estimatedEur, 0.000011)
  assert.throws(() => benchmarkReport(cases, ref, [], [{ id: 'a', labels: [] }]))
})
