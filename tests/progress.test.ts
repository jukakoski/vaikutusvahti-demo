import test from 'node:test'
import assert from 'node:assert/strict'
import { assessmentResponse } from '../server/assessment-response.ts'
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
