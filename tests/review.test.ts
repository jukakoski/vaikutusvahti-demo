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

test('Seulonta erottaa vahvat viitteet, avoimen tuloksen ja tapauksen ilman selviä viitteitä', async () => {
  const { screenProfile } = await import('../src/screening.ts')
  const { makeProfile } = await import('../src/profile.ts')
  const screen = (idea: Parameters<typeof makeProfile>[0]) => screenProfile(makeProfile(idea))
  assert.equal(screen(examples[0]).level, 'noClearIndicators')
  assert.equal(screen(examples[1]).level, 'strong')
  assert.equal(screen(examples[2]).level, 'strong')
  assert.notEqual(
    screen({
      ...examples[0],
      purpose: 'Järjestelmä tekee päätöksen väristä.',
      automated_decision_making: true,
      human_review: false,
    }).level,
    'strong',
  )
  assert.equal(screen({ purpose: 'Kuvitteellinen varauskokeilu' }).level, 'insufficient')
  assert.ok(screen({ purpose: 'Kuvitteellinen varauskokeilu' }).clarify.includes('Henkilötiedot'))
  assert.equal(
    screen({ ...examples[0], special_categories: true, scale: 'Laajamittainen käsittely' }).level,
    'strong',
  )
  assert.equal(
    screen({ ...examples[0], special_categories: true, scale: 'Ei laajamittaista käsittelyä' })
      .level,
    'insufficient',
  )
  assert.equal(screen({ ...examples[0], scale: 'Ei tiedossa' }).level, 'insufficient')
  assert.notEqual(
    screen({ ...examples[1], purpose: 'Kamerasta ei päätellä tunteita työpaikalla.' }).level,
    'strong',
  )
})

test('Välilehden varoitus säilyy myös arvioinnin valmistuttua', async () => {
  const { stageNotice } = await import('../src/stage-notice.ts')
  const { localResult } = await import('../src/review.ts')
  assert.match(
    stageNotice('intake', localResult(examples[1], 'intake')).label,
    /Lakivaroitus.*6 pakollista/,
  )
  assert.match(
    stageNotice('screen', localResult(examples[1], 'screen')).label,
    /viitteet DPIA:n tarpeesta/,
  )
  assert.match(
    stageNotice('screen', localResult({ human_review: false }, 'screen')).label,
    /DPIA-tarve avoin/,
  )
  assert.equal(stageNotice('screen', localResult(examples[0], 'screen')).warning, false)
  assert.equal(stageNotice('risk', localResult(examples[2], 'risk')).warning, true)
})

test('Lapsia koskeva havainto seuraa kenttää, vastausta ja arvioinnin vaihetta', async () => {
  const { makeProfile, fromProfile } = await import('../src/profile.ts')
  const { participantFinding } = await import('../src/review.ts')
  const { screenProfile } = await import('../src/screening.ts')
  const { modelInput } = await import('../server/provider.ts')
  const idea = { ...examples[0], data_subjects: ['Lapset ja aikuiset', 'OMA-TESTIMERKKI'] }
  for (const [value, expected] of [
    [false, 'Ristiriita'],
    [undefined, 'Puuttuva tieto'],
    [true, 'Mahdollinen riski'],
  ] as const) {
    const entry = { ...idea, vulnerable_data_subjects: value }
    const profile = makeProfile(entry)
    for (const stage of ['intake', 'screen', 'risk'] as const) {
      const finding = participantFinding(entry, stage)!
      assert.equal(finding.kind, expected)
      assert.equal(finding.relatedField, 'data_subjects')
      assert.equal(finding.field, 'vulnerable_data_subjects')
      assert.equal(finding.source, 'transparency')
      assert.ok(assess(fromProfile(profile), stage, profile).some((f) => f.id === finding.id))
      const payload = modelInput(entry, assess(entry, stage), profile)
      assert.equal(payload.attention[0].task, finding.task)
      assert.ok(!JSON.stringify(payload).includes('OMA-TESTIMERKKI'))
    }
    assert.equal(screenProfile(profile).level, 'insufficient')
    assert.equal(entry.vulnerable_data_subjects, value)
  }
  const general = participantFinding({ vulnerable_data_subjects: true }, 'intake')!
  assert.equal(general.relatedField, undefined)
  assert.doesNotMatch(general.detail + general.task, /laps/i)
  assert.notEqual(
    participantFinding({ ...idea, vulnerable_data_subjects: true }, 'intake')?.task,
    participantFinding({ ...idea, vulnerable_data_subjects: true }, 'risk')?.task,
  )
  const strong = screenProfile(
    makeProfile({ ...examples[2], data_subjects: ['Lapset'], vulnerable_data_subjects: false }),
  )
  assert.equal(strong.level, 'strong')
  assert.match(strong.reasons.join(' '), /ristiriita/)
})
test('Osallistujien luokitus erottaa esimerkit, roolit, ikärajat ja kiellot', async () => {
  const { participantTags } = await import('../src/participants.ts')
  for (const text of [
    'Lapsia',
    'Lasten huoltajat ja lapset',
    'Alaikäiset varaajat',
    'Alakoululaiset',
    '7–12-vuotiaat',
    'Alle 18-vuotiaat',
  ])
    assert.deepEqual(participantTags({ data_subjects: [text] }), ['childSubjects'])
  assert.deepEqual(participantTags({ users: ['Lapset'] }), ['childUsers'])
  assert.deepEqual(participantTags({ purpose: 'Työpajaan osallistuu myös lapsia.' }), [
    'childPurpose',
  ])
  assert.deepEqual(participantTags({ scale: 'Kaudessa noin 12 lasta.' }), ['childScale'])
  for (const text of [
    'Ei lapsia',
    '0 lasta',
    'Lapset eivät osallistu',
    'Lasten huoltajat',
    'Aikuiset lapset',
    '18–22-vuotiaat',
    'Aikuisopiskelijat',
    'Osallistuuko lapsia?',
    'Lasten kanssa työskentelevät aikuiset',
  ])
    assert.deepEqual(participantTags({ data_subjects: [text] }), [])
  assert.deepEqual(
    participantTags({
      purpose: 'Kouluttaa aikuisia lasten oikeuksista.',
      open_questions: ['Onko lapsia?'],
      service_name: 'Lasten maailma',
    }),
    [],
  )
})
