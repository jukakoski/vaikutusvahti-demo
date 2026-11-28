import test from 'node:test'
import assert from 'node:assert/strict'
import { configuration, makePrioritizer, transport, validateOrder } from '../server/provider.ts'

test('Asetukset tarkistetaan ja malliton tila on oletus', () => {
  assert.equal(configuration({}), null)
  assert.throws(() =>
    configuration({
      VV_PROVIDER: 'compatible',
      VV_BASE_URL: 'http://example.org',
      VV_MODEL: 'test',
    }),
  )
  assert.throws(() =>
    configuration({
      VV_PROVIDER: 'azure',
      VV_BASE_URL: 'https://example.org/openai/v1',
      VV_MODEL: 'test',
      VV_API_KEY: 'fixture',
    }),
  )
  assert.throws(() =>
    configuration({ VV_PROVIDER: 'openrouter', VV_MODEL: 'test', VV_API_KEY: 'fixture' }),
  )
})
test('OpenRouter käyttää vain nimettyä tarjoajaa, verkkokutsu on sidottu ennalta määrättyyn osoitteeseen', async () => {
  const config = configuration({
    VV_PROVIDER: 'openrouter',
    VV_ROUTER_ONLY: 'example',
    VV_API_KEY: 'fixture',
    VV_MODEL: 'example/test',
  })!
  const send: typeof fetch = async (_url, init) => {
    assert.deepEqual(JSON.parse(String(init?.body)).provider, {
      only: ['example'],
      allow_fallbacks: false,
    })
    assert.equal(init?.redirect, 'error')
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer fixture')
    return Response.json({})
  }
  const request = transport(config, send)
  await request('https://openrouter.ai/api/v1/chat/completions', { body: '{}' })
  await assert.rejects(() => request('https://example.org/', { body: '{}' }))
})
test('Azure Responses lähettää avaimen oikeaan otsakkeeseen ja pyytää tallennuksen pois', async () => {
  const config = configuration({
    VV_PROVIDER: 'azure',
    VV_BASE_URL: 'https://example.openai.azure.com/openai/v1',
    VV_MODEL: 'example',
    VV_API_MODE: 'responses',
    VV_API_KEY: 'fixture',
  })!
  await transport(config, async (_url, init) => {
    const headers = new Headers(init?.headers)
    assert.equal(headers.get('api-key'), 'fixture')
    assert.equal(headers.get('authorization'), null)
    assert.equal(JSON.parse(String(init?.body)).store, false)
    return Response.json({})
  })(config.base + '/responses', { body: '{}' })
})
test('Malli voi järjestää vain tunnetut puutteet', () => {
  assert.deepEqual(validateOrder('["risk","purpose"]', ['purpose', 'risk']), ['risk', 'purpose'])
  for (const value of ['[]', '["risk","risk"]', '["approved"]', 'tietosuoja hyväksytty'])
    assert.throws(() => validateOrder(value, ['purpose', 'risk']))
})
test('Täydellinen syöte ei laukaise mallikutsua ja Mastra käsittelee synteettisen Chat-vastauksen', async () => {
  let calls = 0
  const config = configuration({
    VV_PROVIDER: 'compatible',
    VV_MODEL: 'test',
    VV_BASE_URL: 'http://127.0.0.1:10000/v1',
  })!
  const prioritize = makePrioritizer(config, async (_url, init) => {
    calls++
    const request = JSON.parse(String(init?.body))
    assert.equal(request.model, 'test')
    const text = '["safeguard","retention"]'
    if (!request.stream)
      return Response.json({
        id: 'test',
        model: 'test',
        created: 1,
        choices: [
          { index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' },
        ],
      })
    const chunks = [
      { delta: { role: 'assistant', content: text }, finish_reason: null },
      { delta: {}, finish_reason: 'stop' },
    ]
    const lines = chunks
      .map(
        (c) =>
          'data: ' +
          JSON.stringify({ id: 'test', model: 'test', created: 1, choices: [{ index: 0, ...c }] }) +
          '\n\n',
      )
      .join('')
    return new Response(lines + 'data: [DONE]\n\n', {
      headers: { 'Content-Type': 'text/event-stream' },
    })
  })
  assert.deepEqual(await prioritize('documented'), [])
  assert.equal(calls, 0)
  assert.deepEqual(await prioritize('open'), ['safeguard', 'retention'])
  assert.equal(calls, 1)
})
test('Mastra käyttää Responses-reittiä ja purkaa synteettisen vastauksen', async () => {
  const config = configuration({
    VV_PROVIDER: 'compatible',
    VV_MODEL: 'test',
    VV_API_MODE: 'responses',
    VV_BASE_URL: 'http://127.0.0.1:10000/v1',
  })!
  const prioritize = makePrioritizer(config, async (url, init) => {
    assert.equal(String(url), 'http://127.0.0.1:10000/v1/responses')
    assert.equal(JSON.parse(String(init?.body)).store, false)
    return Response.json({
      id: 'resp_test',
      object: 'response',
      created_at: 1,
      model: 'test',
      status: 'completed',
      output: [
        {
          type: 'message',
          id: 'msg_test',
          role: 'assistant',
          status: 'completed',
          content: [{ type: 'output_text', text: '["retention","safeguard"]', annotations: [] }],
        },
      ],
      usage: { input_tokens: 2, output_tokens: 2, total_tokens: 4 },
    })
  })
  assert.deepEqual(await prioritize('open'), ['retention', 'safeguard'])
})
