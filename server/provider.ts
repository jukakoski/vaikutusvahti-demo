import { Agent } from '@mastra/core/agent'
import { createOpenAI } from '@ai-sdk/openai'
import { inspect, type FieldId, type CaseId } from '../src/review.ts'

export function configuration(env: NodeJS.ProcessEnv) {
  const kind = env.VV_PROVIDER
  if (!kind || kind === 'off') return null
  if (!['compatible', 'azure', 'openrouter'].includes(kind))
    throw new Error('Tuntematon palveluntarjoaja.')
  const base = new URL(
    kind === 'openrouter' ? 'https://openrouter.ai/api/v1' : env.VV_BASE_URL || '',
  )
  const loopback = ['127.0.0.1', '[::1]', 'localhost'].includes(base.hostname)
  if (
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    !(base.protocol === 'https:' || (loopback && base.protocol === 'http:'))
  )
    throw new Error('Tarkista endpointin osoite.')
  if (
    kind === 'azure' &&
    (!/^https:$/.test(base.protocol) ||
      !/\.(openai\.azure\.com|services\.ai\.azure\.com)$/.test(base.hostname) ||
      base.pathname.replace(/\/$/, '') !== '/openai/v1')
  )
    throw new Error('Tarkista Foundry v1 -osoite.')
  const model = env.VV_MODEL?.trim()
  if (!model || (!loopback && !env.VV_API_KEY))
    throw new Error('Mallin nimi tai palvelimen avain puuttuu.')
  const api = env.VV_API_MODE || 'chat'
  if (!['chat', 'responses'].includes(api)) throw new Error('Tuntematon API-muoto.')
  const providers = [
    ...new Set(
      (env.VV_ROUTER_ONLY || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
  if (
    kind === 'openrouter' &&
    (!providers.length || providers.some((p) => !/^[a-z0-9][a-z0-9_./-]{0,80}$/i.test(p)))
  )
    throw new Error('Anna OpenRouterin sallitut tarjoajat.')
  return {
    kind,
    base: base.href.replace(/\/$/, ''),
    model,
    api,
    providers,
    key: env.VV_API_KEY || '',
    loopback,
  }
}
type Config = NonNullable<ReturnType<typeof configuration>>
export function transport(config: Config, send: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    const expected = config.base + (config.api === 'chat' ? '/chat/completions' : '/responses')
    if (String(input) !== expected || !init?.body || typeof init.body !== 'string')
      throw new Error('Reitti hylättiin.')
    const payload = JSON.parse(init.body)
    if (config.kind === 'openrouter')
      payload.provider = { only: config.providers, allow_fallbacks: false }
    if (config.api === 'responses') payload.store = false
    const headers = new Headers({ 'content-type': 'application/json' })
    if (config.key) {
      if (config.kind === 'azure') headers.set('api-key', config.key)
      else headers.set('Authorization', 'Bearer ' + config.key)
    }
    const response = await send(expected, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: init.signal,
    })
    if (!response.ok || !response.body) {
      await response.body?.cancel()
      return new Response('{"error":{"message":"Provider unavailable"}}', {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    let total = 0
    const bounded = response.body.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          total += chunk.byteLength
          if (total > 256 * 1024) throw new Error('Liian pitkä vastaus.')
          controller.enqueue(chunk)
        },
      }),
    )
    return new Response(bounded, {
      headers: { 'content-type': response.headers.get('content-type') || 'application/json' },
    })
  }
}
export function validateOrder(answer: string, gaps: FieldId[]): FieldId[] {
  const value = answer.trim()
  const fenced = /^```(?:json)?\s*\n([\s\S]*?)\n```$/.exec(value)
  const ids: unknown = JSON.parse(fenced ? fenced[1] : value)
  if (
    !Array.isArray(ids) ||
    ids.length !== gaps.length ||
    new Set(ids).size !== gaps.length ||
    !ids.every((id) => gaps.includes(id))
  )
    throw new Error('Mallin ehdotus ei vastaa aineistoa.')
  return ids
}
export function makePrioritizer(config: Config, send: typeof fetch = fetch) {
  const provider = createOpenAI({
    baseURL: config.base,
    apiKey: 'handled-by-transport',
    fetch: transport(config, send),
  })
  const agent = new Agent({
    id: 'gap-order',
    name: 'Kysymysten järjestäjä',
    instructions:
      'Prioritize these fictional privacy evidence gaps by urgency for a reviewer. Return only a JSON array of the supplied id strings, exactly once each. Do not add conclusions or prose.',
    model: config.api === 'chat' ? provider.chat(config.model) : provider.responses(config.model),
  })
  return async (caseId: CaseId) => {
    const gaps = inspect(caseId).filter((f) => f.status !== 'documented')
    if (!gaps.length) return []
    const prompt = JSON.stringify(
      gaps.map(({ id, status, question, text }) => ({ id, status, question, text })),
    )
    const response = await agent.generate(prompt, {
      maxSteps: 1,
      modelSettings: { maxOutputTokens: 200 },
      abortSignal: AbortSignal.timeout(40000),
    })
    return validateOrder(
      response.text,
      gaps.map((f) => f.id),
    )
  }
}
