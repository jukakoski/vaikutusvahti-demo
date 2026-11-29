import test from 'node:test'
import assert from 'node:assert/strict'
import { assessmentResponse, createRunClock } from '../server/assessment-response.ts'
import { readAssessment, estimatedEuros } from '../src/assessment-events.ts'
import { localResult } from '../src/review.ts'

test('Concurrent runs retain their own results, queue automatically, and release cancelled slots', async () => {
  const hold = Promise.withResolvers<void>()
  const execute = async () => {
    await hold.promise
    return localResult({ purpose: 'harjoitus' }, 'intake')
  }
  const controller = new AbortController()
  const first = await assessmentResponse(true, controller.signal, execute)
  const second = await assessmentResponse(true, controller.signal, execute)
  const cancelled = new AbortController()
  const third = await assessmentResponse(true, cancelled.signal, () => {
    throw Error('Cancelled job ran')
  })
  const reader = third.body!.getReader()
  assert.match(new TextDecoder().decode((await reader.read()).value), /queued/)
  cancelled.abort()
  const phases: string[] = []
  const fourth = await assessmentResponse(true, controller.signal, async (progress) => {
    progress('intake')
    return localResult({}, 'risk')
  })
  const final = readAssessment(fourth, (p) => phases.push(p))
  hold.resolve()
  await Promise.all([readAssessment(first, () => {}), readAssessment(second, () => {}), final])
  assert.deepEqual(phases, ['queued', 'intake'])
  assert.match(new TextDecoder().decode((await reader.read()).value), /"error"/)
  assert.equal(estimatedEuros({ input: 1000000, output: 1000000 }), 0.66)
})

test('Each phase retains server time across retries, queueing and batched delivery', async () => {
  let now = 100
  const measure = createRunClock(() => now)
  const queued = measure('queued')
  now += 30
  measure()
  now += 7 // starting the workflow
  measure('intake')
  now += 0.3
  measure('sources')
  now += 12
  const analysis = measure('analysis')
  now += 600
  measure('verify')
  now += 3
  measure('analysis')
  now += 200
  measure('verify')
  now += 2
  const final = measure()
  assert.deepEqual(queued, { totalMs: 0, phaseMs: { queued: 0 } })
  assert.deepEqual(analysis.phaseMs, { queued: 30, intake: 0, sources: 12, analysis: 0 })
  assert.deepEqual(final, {
    totalMs: 854,
    phaseMs: { queued: 30, intake: 0, sources: 12, analysis: 800, verify: 5 },
  })
  const response = await assessmentResponse(true, new AbortController().signal, async (report) => {
    report('intake')
    report('sources')
    return localResult({}, 'intake')
  })
  const snapshots: number[] = []
  const result = await readAssessment(response, (_, timing) => snapshots.push(timing!.totalMs))
  assert.equal(snapshots.length, 2)
  assert.ok(result.timing!.totalMs >= snapshots[1])
  assert.ok(result.timing!.phaseMs.sources !== undefined)
})
