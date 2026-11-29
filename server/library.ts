import type { Stage } from '../src/case.ts'
import type { AttachmentRef, Finding } from '../src/review.ts'
import type { SourceId } from '../src/sources.ts'
export type Page = { doc: 1 | 4; page: number; text: string }
const topics: Record<SourceId, string[]> = {
  emotion: ['tekoälyasetus', 'syrjim', 'riskiluok'],
  employees: ['työelämä', 'työnte', 'syrjim'],
  admin: ['hallintolaki', 'automaattis', 'päätöksente'],
  care: ['asiakastiet', 'potila', 'pääsy'],
  basis: ['rekisterinpitä', 'tarkoituk', 'dokument'],
  retention: ['tietosuoja', 'tiedonhallin', 'dokumen'],
  sensitive: ['henkilötieto', 'potila', 'soveltumis'],
  automated: ['päätöksente', 'ihmiskeskei', 'automaattis'],
  transparency: ['laps', 'haavoittuv', 'ymmärrettäv', 'saavutettav'],
  dpia: ['vaikutustenarvio', 'riski', 'arvioi'],
  residual: ['riskien', 'vastuu', 'riskit'],
  measures: ['tietotur', 'laadu', 'virhee'],
  transfer: ['siirto', 'tietovir', 'sijainti'],
  purpose: ['koulut', 'käyttötarko', 'datan'],
}
const stageTerms = {
  intake: ['dokumen', 'tietovir', 'lähtee'],
  screen: ['risk', 'harkin', 'päätöksente'],
  risk: ['turvallis', 'vinoum', 'virhei'],
}
export function retrieve(pages: Page[], stage: Stage, rows: Finding[]): AttachmentRef[] {
  const refs: AttachmentRef[] = []
  for (const source of new Set(rows.map((r) => r.source))) {
    for (const doc of [1, 4] as const) {
      const ranked = pages
        .filter((p) => p.doc === doc && p.text.length > 450 && !/\.{6}/.test(p.text))
        .map((p) => {
          const text = p.text.toLocaleLowerCase('fi')
          const topic = topics[source].reduce(
            (v, k) => v + Math.min(4, text.split(k).length - 1),
            0,
          )
          const stageScore = stageTerms[stage].filter((k) => text.includes(k)).length
          return { page: p.page, score: topic > 0 ? topic * 2 + stageScore : 0 }
        })
        .filter((p) => p.score > 0)
        .sort((a, b) => b.score - a.score || a.page - b.page)
      if (ranked[0]) refs.push({ doc, page: ranked[0].page, source })
    }
  }
  return refs
}
