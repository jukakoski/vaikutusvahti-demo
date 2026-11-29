import test from 'node:test'
import assert from 'node:assert/strict'
import { configuration, modelInput, haiku, validateAnswer, transport } from '../server/provider.ts'
import { examples } from '../src/examples.ts'
import { assess } from '../src/review.ts'
import { buildWorkflow } from '../server/workflow.ts'
const config = configuration({ OPENROUTER_API_KEY: 'fixture' })!
test('Bounded route, missing credentials and no model substitution', async () => {
  assert.equal(configuration({}), null)
  assert.throws(() => configuration({ VV_MODEL: 'other' }))
  let n = 0
  const call = transport(config, async (url, init) => {
    n++
    assert.equal(String(url), 'https://openrouter.ai/api/v1/chat/completions')
    assert.deepEqual(JSON.parse(String(init?.body)).provider, {
      only: ['amazon-bedrock/eu-west-1'],
      allow_fallbacks: false,
      data_collection: 'deny',
    })
    assert.deepEqual(JSON.parse(String(init?.body)).reasoning, { effort: 'low' })
    assert.equal(init?.redirect, 'error')
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer fixture')
    return new Response('secret upstream diagnostic', { status: 503 })
  })
  const request = { body: JSON.stringify({ model: haiku }) }
  const out = await call(config.base + '/chat/completions', request)
  assert.ok(!(await out.text()).includes('secret upstream'))
  await assert.rejects(() => call('https://example.org/', request))
  assert.equal(n, 1)
})
test('Imported and edited free text cannot enter the model prompt', () => {
  const idea = {
    ...examples[0],
    purpose: 'PRIVATE-CANARY',
    open_questions: ['PRIVATE-CANARY'],
    case_id: 'PRIVATE-CANARY',
  }
  const payload = modelInput(idea, assess(idea, 'intake'))
  assert.equal(payload.idea, undefined)
  assert.ok(!JSON.stringify(payload).includes('PRIVATE-CANARY'))
  assert.ok(modelInput(examples[0], assess(examples[0], 'screen')).idea)
})
test('Unverified citation, approval or malformed model answer is rejected', () => {
  const rows = assess(examples[0], 'screen')
  for (const answer of [
    '{}',
    '[]',
    JSON.stringify({
      source: 'bad',
      analysis: 'Tämä on virheellinen vastaus.',
      question: 'Mitä seuraavaksi?',
    }),
    JSON.stringify({
      source: 'dpia',
      analysis: 'Käsittely on hyväksytty automaattisesti.',
      question: 'Mitä seuraavaksi?',
    }),
  ])
    assert.throws(() => validateAnswer(answer, rows))
})
test('Mastra executes the stage agent, bound transport and answer validation', async () => {
  let calls = 0
  const resultText = JSON.stringify({
    source: 'dpia',
    analysis: 'Laajuus vaikuttaa alustavaan arvioon. Tarkista ilmoitetun laajuuden peruste.',
    question: 'Miten arvioitu käyttäjämäärä on laskettu?',
  })
  const flow = buildWorkflow(config, [], async (_, init) => {
    calls++
    const req = JSON.parse(String(init?.body))
    assert.equal(req.model, haiku)
    assert.ok(req.tools.length > 0)
    return Response.json({
      id: 'fixture',
      model: haiku,
      created: 1,
      choices: [
        { index: 0, message: { role: 'assistant', content: resultText }, finish_reason: 'stop' },
      ],
    })
  })
  const result = await (
    await flow.createRun()
  ).start({ inputData: { idea: examples[0], stage: 'screen', useAI: true } })
  assert.equal(result.status, 'success')
  if (result.status === 'success') assert.equal(result.result.ai?.source, 'dpia')
  assert.equal(calls, 1)
})
test('Hosted edition sends only controlled vocabulary, rejects unknown types and arbitrary text', async () => {
  const { makeProfile, fromProfile } = await import('../src/profile.ts')
  const edited = {
    ...examples[1],
    case_id: 'NEVER-TRANSMIT',
    purpose: 'NEVER-TRANSMIT Päättelee työntekijän tunnetilaa kameran kuvasta.',
  }
  const profile = makeProfile(edited)
  assert.ok(!JSON.stringify(profile).includes('NEVER-TRANSMIT'))
  assert.ok(assess(fromProfile(profile), 'intake').some((f) => f.source === 'emotion'))
  for (const invalid of [
    { ...profile, more: 'unsafe' },
    { ...profile, fields: ['unsafe'] },
    { ...profile, concepts: ['unsafe'] },
  ])
    assert.throws(() => fromProfile(invalid))
})
test('RAG returns an actual law passage and fragment URL, only law excerpts enter the model tool', async () => {
  const { searchIndex } = await import('../server/index.ts')
  const { lawSearch } = await import('../server/skills.ts')
  const { readFile } = await import('node:fs/promises')
  const index = JSON.parse(
    await readFile(new URL('../server/public-law.json', import.meta.url), 'utf8'),
  )
  index.documents.push({
    id: 'guide:test',
    kind: 'guidance',
    title: 'harjoitus',
    section: 'Tietojen dokumentaatio',
    text: 'GUIDE-CANARY riskienhallinta valvonta',
    url: 'https://example.org/',
  })
  const hits = searchIndex(index, examples[2], 'screen', assess(examples[2], 'screen'))
  assert.ok(hits.some((h) => h.url.includes('#art_22') && h.excerpt.length > 30))
  const tool = lawSearch(['automated'], hits)
  const output = await tool.execute!({ id: 'automated' }, {} as never)
  assert.ok(JSON.stringify(output).includes('#art_22'))
  assert.ok(!JSON.stringify(output).includes('GUIDE-CANARY'))
})

test('AI usage includes both the tool request and final answer, and omits absent form values', async () => {
  const idea = { human_review: false }
  const rows = assess(idea, 'intake')
  const input = modelInput(idea, rows)
  assert.equal(input.fieldStates['Ihmisen tarkastus'], 'Ei')
  assert.equal(input.fieldStates['Säilytys ja poisto'], 'Ei annettu')
  assert.equal(
    input.findings.some((r) => r.id === 'field-purpose'),
    false,
  )
  const phases: string[] = []
  let calls = 0
  const flow = buildWorkflow(
    config,
    [],
    async () => {
      calls++
      const message =
        calls === 1
          ? {
              role: 'assistant',
              content: null,
              tool_calls: [
                {
                  id: 'lookup',
                  type: 'function',
                  function: { name: 'lawSearch', arguments: '{"id":"basis"}' },
                },
              ],
            }
          : {
              role: 'assistant',
              content: JSON.stringify({
                source: 'basis',
                analysis: 'Ilmoitettu ihmistarkistuksen puuttuminen on syytä selvittää.',
                question: 'Miten ihmisen osallistuminen järjestetään?',
              }),
            }
      return Response.json({
        id: 'fixture',
        model: haiku,
        created: 1,
        choices: [{ index: 0, message, finish_reason: calls === 1 ? 'tool_calls' : 'stop' }],
        usage: {
          prompt_tokens: calls * 100,
          completion_tokens: calls * 11,
          total_tokens: calls * 111,
        },
      })
    },
    undefined,
    undefined,
    { progress: (p) => phases.push(p) },
  )
  const result = await (
    await flow.createRun()
  ).start({ inputData: { idea, stage: 'intake', useAI: true } })
  assert.equal(result.status, 'success')
  if (result.status === 'success')
    assert.deepEqual(result.result.ai?.usage, { input: 300, output: 33 })
  assert.equal(calls, 2)
  assert.deepEqual(phases, ['intake', 'sources', 'analysis', 'verify'])
})

test('Incomplete output gets one same-route completion attempt and includes both token reports', async () => {
  let calls = 0
  const flow = buildWorkflow(config, [], async (_, init) => {
    calls++
    const payload = JSON.parse(String(init?.body))
    assert.equal(payload.model, haiku)
    if (calls === 2) {
      assert.equal(payload.tools, undefined)
      assert.equal(payload.response_format.json_schema.strict, true)
      assert.deepEqual(payload.response_format.json_schema.schema.required, [
        'analysis',
        'question',
        'source',
      ])
    }
    const content =
      calls === 1
        ? '{"analysis":'
        : JSON.stringify({
            source: 'dpia',
            analysis: 'Käsittelyn laajuus on tarkistettava ennen jatkoa.',
            question: 'Millä perusteella laajuus todetaan?',
          })
    return Response.json({
      id: 'fixture',
      model: haiku,
      created: 1,
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content },
          finish_reason: calls === 1 ? 'length' : 'stop',
        },
      ],
      usage: { prompt_tokens: 120, completion_tokens: 32, total_tokens: 152 },
    })
  })
  const run = await (
    await flow.createRun()
  ).start({ inputData: { idea: examples[0], stage: 'screen', useAI: true } })
  assert.equal(run.status, 'success')
  if (run.status === 'success') assert.deepEqual(run.result.ai?.usage, { input: 240, output: 64 })
  assert.equal(calls, 2)
})

test('Valmiiksi kuvattu lapsiryhmä ei muutu puuttuvaksi valinnaksi mallin yhteenvedossa', () => {
  const rows = assess({ data_subjects: ['Lapset'], vulnerable_data_subjects: true }, 'risk')
  const response = (analysis: string) =>
    JSON.stringify({
      source: 'transparency',
      analysis,
      question: 'Miten palvelun omistaja testaa lapsen ohjeen ymmärrettävyyttä?',
    })
  assert.throws(() =>
    validateAnswer(response('Lasten tietojen käsittelyn valinta jää täydennettäväksi.'), rows),
  )
  assert.throws(() => validateAnswer(response('Lomakkeesta ei selviä, osallistuuko lapsia.'), rows))
  assert.ok(
    validateAnswer(
      response('Lapsi voi tarvita apua virheen korjaamiseen. Auttajan rooli on vielä avoin.'),
      rows,
    ),
  )
})

test('Avustaja tarkistaa uudelleen vahvistetun ryhmän kanssa ristiriitaisen mallivastauksen', async () => {
  const idea = { data_subjects: ['Kerholapset', 'Lapset'], vulnerable_data_subjects: true }
  let calls = 0
  const flow = buildWorkflow(config, [], async (_, init) => {
    const prompt = JSON.parse(String(init?.body)).messages.at(-1).content
    assert.match(JSON.stringify(prompt), /Haavoittuvuuden valinta on Kyllä/)
    const analysis =
      ++calls === 1
        ? 'Lasten tietojen käsittelyn valinta jää täydennettäväksi.'
        : 'Lapselle tulee tarjota ymmärrettävä ohje tietojen korjaamisesta.'
    const content = JSON.stringify({
      analysis,
      question: 'Kuka testaa lapsen ikätasolle sopivan ohjeen?',
      source: 'transparency',
    })
    return Response.json({
      id: 'fixture',
      model: haiku,
      created: 1,
      choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 40, completion_tokens: 20 },
    })
  })
  const run = await (
    await flow.createRun()
  ).start({ inputData: { idea, stage: 'risk', useAI: true } })
  assert.equal(run.status, 'success')
  assert.equal(calls, 2)
  if (run.status === 'success') {
    assert.match(run.result.ai!.analysis, /ymmärrettävä ohje/)
    assert.deepEqual(run.result.ai?.usage, { input: 80, output: 40 })
  }
})

test('Lapsihavainto ei oikeuta ratkaisemaan DPIA-velvollisuutta yksinään', () => {
  const rows = assess({ data_subjects: ['Lapset'], vulnerable_data_subjects: false }, 'risk')
  function answer(claim: string) {
    return JSON.stringify({
      source: 'transparency',
      analysis: 'Lasten osallistuminen ja Ei-valinta ovat ristiriidassa. ' + claim,
      question: 'Korjaatko haavoittuvuusvalinnan?',
    })
  }
  assert.throws(() =>
    validateAnswer(
      answer('Lasten osallistuminen yksin ratkaisee DPIA-velvollisuuden tarpeen arvioinnin.'),
      rows,
    ),
  )
  assert.ok(
    validateAnswer(answer('Lasten osallistuminen ei yksin ratkaise DPIA-velvollisuutta.'), rows),
  )
})

test('Kohdennetut havainnot säilyvät rinnakkain ja säilytyskuvauksen tila välittyy ilman tekstiä', () => {
  for (const [retention, state] of [
    [undefined, 'Ei annettu'],
    ['Selvitetään', 'Ilmoitettu avoimeksi'],
    ['PRIVATE-RETENTION', 'Kuvattu'],
  ] as const) {
    const idea = { retention, training_use: true, vulnerable_data_subjects: true }
    const input = modelInput(idea, assess(idea, 'intake'))
    assert.equal(input.fieldStates['Säilytys ja poisto'], state)
    assert.ok(input.findings.some((r) => r.id === 'training'))
    assert.ok(input.attention.some((r) => r.field === 'Haavoittuvassa asemassa olevia'))
    assert.equal(input.findings.some((r) => r.id === 'field-retention'), state !== 'Kuvattu')
    if (state === 'Ei annettu') assert.ok(input.law.some((r) => r.id === 'retention'))
    assert.ok(!JSON.stringify(input).includes('PRIVATE-RETENTION'))
  }
})

test('Palvelimen päättelytaso välittyy mallikutsuun ja tuntematon arvo hylätään', async () => {
  assert.throws(() => configuration({ OPENROUTER_API_KEY: 'fixture', VV_REASONING_EFFORT: 'other' }))
  const medium = configuration({ OPENROUTER_API_KEY: 'fixture', VV_REASONING_EFFORT: 'medium' })!
  await transport(medium, async (_, init) => {
    const body = JSON.parse(String(init?.body))
    assert.deepEqual(body.reasoning, { effort: 'medium' })
    assert.deepEqual(body.provider.only, ['amazon-bedrock/eu-west-1'])
    assert.equal(body.provider.allow_fallbacks, false)
    return Response.json({})
  })(medium.base + '/chat/completions', { body: JSON.stringify({ model: haiku }) })
})

test('Hylätty viite korjataan kerran samoilla ehdoilla ja toistuva virhe pysäyttää arvion', async () => {
  for (const correct of [true, false]) {
    let calls = 0
    const flow = buildWorkflow(config, [], async () => {
      calls++
      const content = JSON.stringify({
        source: calls === 2 && correct ? 'dpia' : 'unavailable',
        analysis: 'Käsittelyn laajuus ja tarkoitus on arvioitava yhdessä.',
        question: 'Miten rekisterinpitäjä arvioi käsittelyn laajuutta?',
      })
      return Response.json({
        id: 'fixture',
        model: haiku,
        created: 1,
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      })
    })
    const run = await (await flow.createRun()).start({
      inputData: { idea: examples[0], stage: 'screen', useAI: true },
    })
    assert.equal(calls, 2)
    assert.equal(run.status, correct ? 'success' : 'failed')
    if (run.status === 'success') assert.deepEqual(run.result.ai?.usage, { input: 20, output: 10 })
  }
})

test('Lain esimerkki tai aikuisen tuen tarve ei tuo lapsiryhmää käyttäjän arvioon', () => {
  for (const idea of [{}, { vulnerable_data_subjects: true, data_subjects: ['Avustetut aikuiset'] }]) {
    const rows = assess(idea, 'risk')
    const answer = (analysis: string) => JSON.stringify({
      analysis, question: 'Kuka testaa suojatoimen käytännössä?', source: rows[0].source,
    })
    assert.throws(() => validateAnswer(answer('Ilmoitettu lapsiryhmä tarvitsee lisäsuojaa.'), rows))
    assert.throws(() => validateAnswer(answer('Testaa pääsy lapsille tarkoitettuihin tietoihin.'), rows))
    assert.ok(validateAnswer(answer('Tieto voi paljastua, jos käyttöoikeus on liian laaja.'), rows))
  }
})
