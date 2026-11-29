import { screenProfile } from '../src/screening.ts'
import { makeProfile, type Profile } from '../src/profile.ts'
import type { Phase } from '../src/assessment-events.ts'
import { createStep, createWorkflow } from '@mastra/core/workflows'
import { z } from 'zod'
import { assess, type Result, type Finding, type AttachmentRef } from '../src/review.ts'
import type { Idea, Stage } from '../src/case.ts'
import { evaluate, type Config } from './provider.ts'
import { emptyIndex, searchIndex, type Index } from './index.ts'
import type { IndexedRef } from '../src/review.ts'
import { retrieve, type Page } from './library.ts'

const requestSchema = z.object({
  idea: z.custom<Idea>(),
  stage: z.enum(['intake', 'screen', 'risk']),
  useAI: z.boolean(),
})
const evidenceSchema = requestSchema.extend({
  findings: z.array(z.custom<Finding>()),
  references: z.array(z.custom<AttachmentRef>()),
  indexed: z.array(z.custom<IndexedRef>()),
})
const outputSchema = z.custom<Result>()
export function buildWorkflow(
  config: Config | null,
  pages: Page[],
  send: typeof fetch = fetch,
  index: Index = emptyIndex,
  externalSearch?: (idea: Idea, stage: Stage) => Promise<IndexedRef[]>,
  {
    progress,
    signal,
    profile,
  }: { progress?: (phase: Phase) => void; signal?: AbortSignal; profile?: Profile } = {},
) {
  const search = createStep({
    id: 'evidence',
    inputSchema: requestSchema,
    outputSchema: evidenceSchema,
    execute: async ({ inputData }) => {
      signal?.throwIfAborted()
      progress?.('intake')
      const findings = assess(inputData.idea, inputData.stage, profile)
      progress?.('sources')
      return {
        ...inputData,
        findings,
        references: retrieve(pages, inputData.stage, findings),
        indexed: externalSearch
          ? await externalSearch(inputData.idea, inputData.stage)
          : searchIndex(index, inputData.idea, inputData.stage, findings),
      }
    },
  })
  const review = createStep({
    id: 'assessment',
    inputSchema: evidenceSchema,
    outputSchema,
    execute: async ({ inputData: data }) => {
      const result: Result = {
        findings: data.findings,
        screening:
          data.stage === 'screen' ? screenProfile(profile ?? makeProfile(data.idea)) : undefined,
        references: data.references,
        indexed: data.indexed,
        library: pages.length
          ? 'Paikalliset liitteet ja julkinen lakikokoelma'
          : 'Julkinen lakikokoelma · paikallisia liitteitä ei ladattu',
        mode: 'Paikallinen sääntöarvio',
      }
      if (!data.useAI) return result
      if (!config) throw Error('Malliasetukset puuttuvat.')
      signal?.throwIfAborted()
      progress?.('analysis')
      const ai = await evaluate(
        config,
        data.stage,
        data.idea,
        data.findings,
        send,
        data.indexed,
        progress,
        signal,
        profile,
      )
      return { ...result, ai, mode: 'AI-avustajan arvio', model: config.display }
    },
  })
  return createWorkflow({
    id: 'idea-assessment',
    inputSchema: requestSchema,
    outputSchema,
    options: { shouldPersistSnapshot: () => false },
  })
    .then(search)
    .then(review)
    .commit()
}
