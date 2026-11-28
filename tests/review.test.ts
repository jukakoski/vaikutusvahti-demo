import test from 'node:test'
import assert from 'node:assert/strict'
import { inspect, recordReview } from '../src/review.ts'

test('Puuttuva ja epävarma näyttö pysyvät erillään', () => {
  const rows = inspect('open')
  assert.equal(rows.filter((f) => f.status === 'documented').length, 3)
  assert.equal(rows.find((f) => f.id === 'retention')?.status, 'missing')
  assert.equal(rows.find((f) => f.id === 'safeguard')?.status, 'uncertain')
})
test('Täydennetty tapaus kattaa 35(7)(a–d) lähtötietojen tasolla', () => {
  const rows = inspect('documented')
  assert.deepEqual(
    [...new Set(rows.map((f) => f.article))],
    ['35(7)(a)', '35(7)(b)', '35(7)(c)', '35(7)(d)'],
  )
  assert.ok(rows.every((f) => f.status === 'documented' && f.source.includes('§')))
})
test('Jatkotoimi vaatii ihmisen roolin, perustelun ja riittävän näytön', () => {
  assert.throws(() =>
    recordReview('open', 'forward', 'Näyttö on puutteellinen.', 'Prosessivastaava'),
  )
  assert.throws(() => recordReview('open', 'clarify', 'Lyhyt', 'Prosessivastaava'))
  assert.throws(() => recordReview('open', 'clarify', 'Näyttö on puutteellinen.', 'Kielimalli'))
  const entry = recordReview(
    'documented',
    'forward',
    'Lähteet toimitettu jatkoarvioon.',
    'Tietosuoja-asiantuntija',
  )
  assert.match(entry.action, /jatkoarvioon/)
  assert.equal(entry.evidence.length, 5)
})
