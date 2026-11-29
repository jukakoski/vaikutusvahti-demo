import { streamType, type AssessmentEvent, type Progress } from '../src/assessment-events.ts'
import type { Result } from '../src/review.ts'

type Execute = (progress: (phase: Progress) => void, signal: AbortSignal) => Promise<Result>
class QueueFull extends Error {}
const capacity = process.env.VV_AI_PARALLELISM === '1' ? 1 : 2
const waiting: Array<() => void> = []
let running = 0

async function withSlot(
  execute: Execute,
  progress: (phase: Progress) => void,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  if (running >= capacity) {
    if (waiting.length >= 8)
      throw new QueueFull('Arviointijono on täynnä. Kokeile hetken kuluttua uudelleen.')
    progress('queued')
    await new Promise<void>((resolve, reject) => {
      const start = () => {
        signal.removeEventListener('abort', cancel)
        resolve()
      }
      const cancel = () => {
        const pos = waiting.indexOf(start)
        if (pos >= 0) waiting.splice(pos, 1)
        reject(signal.reason)
      }
      waiting.push(start)
      signal.addEventListener('abort', cancel, { once: true })
    })
  } else running++
  try {
    signal.throwIfAborted()
    return await execute(progress, signal)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else running--
  }
}
const failure = 'AI-avustajan arviota ei saatu valmiiksi. Voit käynnistää arvion uudelleen.'
export async function assessmentResponse(
  stream: boolean,
  signal: AbortSignal,
  execute: Execute,
): Promise<Response> {
  const cancel = new AbortController()
  const lifetime = AbortSignal.any([signal, cancel.signal, AbortSignal.timeout(240_000)])
  const headers = { 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' }
  function message(error: unknown) {
    return error instanceof QueueFull ? error.message : failure
  }
  if (!stream) {
    try {
      return Response.json(await withSlot(execute, () => {}, lifetime), { headers })
    } catch (error) {
      return Response.json(
        { error: message(error) },
        { status: error instanceof QueueFull ? 429 : 502, headers },
      )
    }
  }
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: AssessmentEvent) => {
        if (!cancel.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'))
      }
      const heartbeat = setInterval(() => {
        if (!cancel.signal.aborted) controller.enqueue(encoder.encode('\n'))
      }, 10000)
      try {
        const result = await withSlot(
          execute,
          (phase) => emit({ type: 'progress', phase }),
          lifetime,
        )
        emit({ type: 'result', result })
      } catch (error) {
        emit({ type: 'error', error: message(error) })
      } finally {
        clearInterval(heartbeat)
        if (!cancel.signal.aborted) controller.close()
      }
    },
    cancel() {
      cancel.abort()
    },
  })
  return new Response(body, {
    headers: { ...headers, 'Content-Type': streamType + '; charset=utf-8' },
  })
}
