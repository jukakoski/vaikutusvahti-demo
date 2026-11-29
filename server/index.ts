import type { Idea, Stage } from '../src/case.ts'
import type { Finding, IndexedRef } from '../src/review.ts'
import type { SourceId } from '../src/sources.ts'
export type Document = Omit<IndexedRef, 'excerpt'> & { text: string }
export type Index = {
  updated: string
  documents: Document[]
  failures: { source: string; error: string }[]
}
export const emptyIndex: Index = { updated: '', documents: [], failures: [] }
const gdpr = (n: number) => 'eu:02016R0679-20160504:' + n
const anchors: Record<SourceId, string[]> = {
  basis: [gdpr(6), gdpr(5)],
  retention: [gdpr(5)],
  sensitive: [gdpr(9)],
  automated: [gdpr(22)],
  transparency: [gdpr(12)],
  dpia: [gdpr(35)],
  measures: [gdpr(32), gdpr(35)],
  residual: [gdpr(36)],
  transfer: [gdpr(44), gdpr(46)],
  purpose: [gdpr(6), gdpr(5)],
  emotion: ['eu:02024R1689-20260727:5', 'eu:02024R1689-20260727:3'],
  employees: ['fi:2004/759:chp_2__sec_3'],
  admin: ['fi:2003/434:part_2__chp_8b__sec_53e', 'fi:2003/434:part_2__chp_8b__sec_53f'],
  care: ['fi:2023/703:part_1__chp_2__sec_9', 'fi:2023/703:part_1__chp_2__sec_10'],
}
const ignore = new Set([
  'joide',
  'jossa',
  'jonka',
  'osalt',
  'kuten',
  'tulee',
  'tieto',
  'jotka',
  'voiva',
  'voida',
  'taikk',
  'tämä',
  'sekä',
])
function terms(text: string) {
  return new Set(
    (text.toLocaleLowerCase('fi').match(/[a-zäöå]{4,}/g) ?? [])
      .map((word) => word.slice(0, 5))
      .filter((word) => !ignore.has(word)),
  )
}
const queryTerms = {
  intake: 'tiedot dokumentaatio käyttötarkoitus läpinäkyvyys',
  screen: 'oikeudet vaikutukset riski arviointi yhdenvertaisuus',
  risk: 'haitta suojatoimenpide valvonta syrjintä riskienhallinta',
}
function rank(text: string, words: Set<string>) {
  let score = 0
  for (const w of terms(text)) if (words.has(w)) score++
  return score
}
export function searchIndex(
  index: Index,
  idea: Idea,
  stage: Stage,
  rows: Pick<Finding, 'source' | 'title'>[],
): IndexedRef[] {
  const words = terms(
    [
      idea.purpose,
      idea.scale,
      ...(idea.personal_data ?? []),
      ...(idea.data_subjects ?? []),
      queryTerms[stage],
      ...rows.map((r) => r.title),
    ].join(' '),
  )
  const targeted = new Map<string, SourceId>()
  for (const { source } of rows)
    for (const id of anchors[source]) if (!targeted.has(id)) targeted.set(id, source)
  const selected = index.documents.filter((d) => targeted.has(d.id))
  const ranked = index.documents
    .filter((d) => !targeted.has(d.id))
    .map((d) => ({ d, score: 3 * rank(d.section, words) + rank(d.text.slice(0, 1800), words) }))
    .filter((x) => x.score > 2)
    .sort((a, b) => b.score - a.score)
  for (const kind of ['law', 'guidance'] as const) {
    const origins = new Set<string>()
    for (const { d } of ranked) {
      if (d.kind !== kind || origins.has(d.title)) continue
      origins.add(d.title)
      selected.push(d)
      if (origins.size === 2) break
    }
  }
  return selected.map((d) => {
    const paragraphs = d.text.split(/(?<=[.!?;])\s+/).filter((t) => t.length > 30)
    if (d.id === gdpr(12)) words.add('lapse')
    if (d.id === 'eu:02024R1689-20260727:5') words.add('tunte')
    const best = paragraphs
      .map((t) => ({ t, score: rank(t, words) }))
      .sort((a, b) => b.score - a.score)[0]
    return {
      id: d.id,
      kind: d.kind,
      title: d.title,
      section: d.section,
      url: d.url,
      excerpt: (best?.t ?? d.text).slice(0, 950),
      topic: targeted.get(d.id),
    }
  })
}

// IDs in the public index carry the official act and section independently of its translated heading.
export const indexedActs = {
  gdpr: 'eu:02016R0679-20160504',
  'ai-act': 'eu:02024R1689-20260727',
  ...Object.fromEntries(
    [
      '2003/434',
      '2004/759',
      '2023/703',
      '2019/906',
      '2018/1050',
      '1999/621',
      '2014/1325',
      '1986/609',
      '2016/1397',
      '2025/124',
    ].map((code) => [code, 'fi:' + code]),
  ),
}
export function lookupProvision(index: Index, act: string, section: string): IndexedRef[] {
  const prefix = (indexedActs as Record<string, string>)[act]
  if (!Object.hasOwn(indexedActs, act) || !/^[1-9]\d{0,2}[a-z]?$/.test(section)) return []
  return index.documents
    .filter(
      (d) =>
        d.kind === 'law' &&
        (d.id === prefix + ':' + section ||
          (d.id.startsWith(prefix + ':') &&
            d.id.split(':').at(-1)?.split('__').at(-1) === 'sec_' + section)),
    )
    .map(({ text, ...ref }) => ({ ...ref, excerpt: text.slice(0, 950) }))
}
