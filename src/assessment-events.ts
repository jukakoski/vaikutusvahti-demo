import type { Result } from './review.ts'

export const phases = ['intake', 'sources', 'analysis', 'verify'] as const
export type Phase = (typeof phases)[number]
export type Progress = Phase | 'sending' | 'queued'
export type Usage = { input: number; output: number }
export function estimatedEuros({ input, output }: Usage) {
  return (input * 0.11 + output * 0.55) / 1_000_000
}
export type AssessmentEvent =
  | { type: 'progress'; phase: Progress }
  | { type: 'result'; result: Result }
  | { type: 'error'; error: string }
export const streamType = 'application/x-ndjson'

export async function readAssessment(
  response: Response,
  onProgress: (phase: Progress) => void,
): Promise<Result> {
  if (!response.headers.get('content-type')?.includes(streamType)) {
    const body = await response.json()
    if (!response.ok) throw Error(body.error || 'Arviointi epäonnistui.')
    return body
  }
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader()
  if (!reader) throw Error('Arvioinnin yhteys katkesi.')
  let pending = '',
    receivedResult = false
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done)
        throw Error('Yhteys katkesi ennen arvion valmistumista. Voit käynnistää arvion uudelleen.')
      pending += value
      let boundary
      while ((boundary = pending.indexOf('\n')) >= 0) {
        const line = pending.slice(0, boundary).trim()
        pending = pending.slice(boundary + 1)
        if (!line) continue
        const event: AssessmentEvent = JSON.parse(line)
        if (event.type === 'error') throw Error(event.error)
        if (event.type === 'result') {
          receivedResult = true
          return event.result
        }
        if (event.type === 'progress') onProgress(event.phase)
      }
    }
  } finally {
    if (!receivedResult) await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
