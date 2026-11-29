import test from 'node:test'
import assert from 'node:assert/strict'
import { fields, parseIdea, supplied } from '../src/case.ts'
import { examples } from '../src/examples.ts'
import { assess, warnings, publicEvidence } from '../src/review.ts'
import { retrieve } from '../server/library.ts'
test('Typed contract preserves every value, missing and false', () => {
  assert.equal(fields.length, 18)
  assert.deepEqual(parseIdea(examples[0]), examples[0])
  assert.equal(supplied(false), true)
  assert.equal(supplied(undefined), false)
  for (const input of [
    [],
    {},
    null,
    { human_review: 'false' },
    { users: 'role' },
    { purpose: null },
    { unknown: 0 },
  ])
    assert.throws(() => parseIdea(input))
})
test('Two legal issues, one plausible idea and no automatic approval', () => {
  assert.equal(warnings(examples[0]).length, 0)
  assert.ok(warnings(examples[1]).some((r) => r.source === 'emotion'))
  assert.ok(warnings(examples[2]).some((r) => r.source === 'automated'))
  for (const idea of examples)
    for (const stage of ['intake', 'screen', 'risk'] as const) {
      const rows = assess(idea, stage)
      assert.ok(rows.length && rows.every((f) => f.role && f.source && f.task))
      assert.ok(publicEvidence(rows).every((s) => s.url.startsWith('https://')))
    }
  assert.ok(
    assess({ retention: 'Selvitetään' }, 'intake').some(
      (f) => f.field === 'retention' && f.kind === 'Tarkistettava',
    ),
  )
  assert.ok(assess({}, 'screen').some((f) => f.kind === 'Puuttuva tieto'))
  assert.ok(assess({ special_categories: true }, 'intake').some((f) => f.source === 'sensitive'))
})
test('Local retrieval ranks actual pages by stage and topic', () => {
  const pages = [
    { doc: 1 as const, page: 3, text: 'työelämä '.repeat(65) },
    { doc: 4 as const, page: 6, text: 'päätöksente '.repeat(60) },
    { doc: 1 as const, page: 4, text: 'hallintolaki '.repeat(55) },
  ]
  const refs = retrieve(pages, 'screen', assess(examples[2], 'screen'))
  assert.ok(refs.some((r) => r.page === 4 && r.source === 'admin'))
  assert.ok(refs.some((r) => r.doc === 4))
  assert.deepEqual(retrieve([], 'screen', assess(examples[1], 'screen')), [])
})

test('A sensitive-data contradiction stays visible on every stage', () => {
  const idea = { personal_data: ['Diagnoosi'], special_categories: false }
  for (const stage of ['intake', 'screen', 'risk'] as const)
    assert.ok(
      assess(idea, stage).some((f) => f.id === 'health-conflict' && f.source === 'sensitive'),
    )
})
