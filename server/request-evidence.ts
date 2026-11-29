import { makeProfile } from '../src/profile.ts'
import type { Idea, Stage } from '../src/case.ts'
import type { IndexedRef } from '../src/review.ts'
export async function requestEvidence(
  idea: Idea,
  stage: Stage,
  profile = makeProfile(idea),
): Promise<IndexedRef[]> {
  const response = await fetch(
    new URL('/search', process.env.VV_RAG_URL || 'http://127.0.0.1:8080'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, stage }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    },
  )
  if (!response.ok) throw Error('Lähdehaku ei vastannut.')
  const hits: IndexedRef[] = await response.json()
  if (
    !Array.isArray(hits) ||
    !hits.length ||
    hits.some((h) => !['law', 'guidance'].includes(h.kind) || !h.url.startsWith('https://'))
  )
    throw Error('Lähteitä ei voitu varmistaa.')
  return hits
}
