import test from 'node:test'
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes, createHash } from 'node:crypto'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

async function start(t, path, env) {
  const child = fork(new URL(path, import.meta.url), [], {
    env: { ...process.env, ...env },
    silent: true,
    execArgv: [],
  })
  t.after(() => child.kill())
  const listening = new Promise((resolve, reject) => {
    child.once('message', (msg) => resolve(msg.address.port))
    child.once('exit', (code) => reject(Error('Palvelu pysähtyi ennen valmiutta: ' + code)))
    child.once('error', reject)
  })
  return { child, port: await listening }
}
test('MCP-asiakas käyttää julkista lähdehakua ja vaiheita', { timeout: 20000 }, async (t) => {
  const token = randomBytes(32).toString('hex')
  const rag = await start(t, '../../server/rag-service.ts', {
    VV_RAG_HOST: '127.0.0.1',
    VV_RAG_PORT: '0',
    VV_RAG_INDEX_DIR: '',
  })
  const { port } = await start(t, '../start.mjs', {
    VV_MCP_HOST: '127.0.0.1',
    VV_MCP_PORT: '0',
    VV_RAG_URL: 'http://127.0.0.1:' + rag.port,
    VV_MCP_TOKEN_SHA256: createHash('sha256').update(token).digest('hex'),
  })
  const url = new URL('http://127.0.0.1:' + port + '/mcp')
  const headers = { authorization: 'Bearer ' + token }
  await t.test('palvelu vaatii oman tunnisteen ja torjuu selainalkuperän', async () => {
    assert.equal((await fetch(url, { method: 'POST' })).status, 401)
    assert.equal(
      (await fetch(url, { method: 'POST', headers: { ...headers, origin: 'https://example.org' } }))
        .status,
      403,
    )
    assert.equal((await fetch(url, { headers })).status, 405)
    assert.equal(
      (
        await fetch(url, {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({ data: 'a'.repeat(17000) }),
        })
      ).status,
      413,
    )
  })
  const client = new Client({ name: 'synteettinen-projekti', version: '1' })
  await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers } }))
  t.after(() => client.close())
  const call = (name, args) => client.callTool({ name, arguments: args })
  await t.test('kättely ja neljän työkalun löydettävyys', async () => {
    const list = await client.listTools()
    assert.deepEqual(list.tools.map((x) => x.name).sort(), [
      'dpia_intake',
      'dpia_risks',
      'dpia_screen',
      'law_lookup',
    ])
    assert.ok(list.tools.every((x) => x.annotations.readOnlyHint))
  })
  await t.test('lapsiristiriita, tyhjä ja nimenomainen Ei sekä virallinen artikla', async () => {
    const input = {
      fields: { data_subjects: 'described', vulnerable_data_subjects: false },
      concepts: ['childSubjects'],
    }
    const { structuredContent: out } = await call('dpia_intake', input)
    assert.equal(out.fieldStates.vulnerable_data_subjects, 'no')
    assert.equal(out.fieldStates.human_review, 'missing')
    assert.ok(
      out.findings.some(
        (f) =>
          f.id === 'children-conflict' &&
          f.relatedField === 'data_subjects' &&
          f.legalSource.url.endsWith('#art_12'),
      ),
    )
    assert.ok(out.citations.some((c) => c.kind === 'law' && c.url.endsWith('#art_12') && c.excerpt))
    const missing = await call('dpia_intake', { fields: {}, concepts: ['childSubjects'] })
    assert.ok(missing.structuredContent.findings.some((f) => f.id === 'children-unset'))
  })
  await t.test('seulonnan vahva ja avoin tulos sekä riskiluonnoksen vastuu', async () => {
    const input = {
      fields: { special_categories: true, scale: 'described' },
      concepts: ['largeScope'],
    }
    assert.equal((await call('dpia_screen', input)).structuredContent.screening.level, 'strong')
    assert.equal(
      (await call('dpia_screen', { fields: {} })).structuredContent.screening.level,
      'insufficient',
    )
    const out = (await call('dpia_risks', input)).structuredContent
    assert.ok(out.findings.some((f) => f.id === 'residual' && f.role && f.task))
    assert.ok(out.citations.some((c) => c.url.endsWith('#art_36')))
  })
  await t.test('lakihaku palauttaa indeksoidun artiklan sekä poiminnan', async () => {
    const refs = (await call('law_lookup', { topic: 'dpia' })).structuredContent.citations
    assert.ok(refs.length && refs.every((c) => c.section && c.excerpt && c.url.endsWith('#art_35')))
  })
  await t.test('haku säädöksen ja artiklan tai pykälän mukaan sekä puuttuva osuma', async () => {
    for (const [act, section, anchor] of [
      ['gdpr', '35', '#art_35'],
      ['2004/759', '3', 'sec_3'],
    ]) {
      const r = await call('law_lookup', { act, section })
      assert.equal(r.structuredContent.found, true)
      assert.ok(r.structuredContent.citations.every((c) => c.url.endsWith(anchor)))
    }
    const empty = await call('law_lookup', { act: 'gdpr', section: '999' })
    assert.deepEqual(empty.structuredContent.citations, [])
    assert.equal(empty.structuredContent.found, false)
    assert.equal(
      (await call('law_lookup', { topic: 'dpia', act: 'gdpr', section: '35' })).isError,
      true,
    )
  })
  await t.test('työkalu hyväksyy vain sovitut luokitukset', async () => {
    for (const args of [
      { fields: { purpose: 'lähdekoodikatkelma' } },
      { fields: {}, path: 'tiedosto.ts' },
      { fields: {}, concepts: ['tuntematon-aihe'] },
    ])
      assert.equal((await call('dpia_screen', args)).isError, true)
    assert.equal((await call('law_lookup', { topic: 'tiedosto.ts' })).isError, true)
  })
  await t.test('lähdepalvelun katkos jättää arvioinnin avoimeksi', async () => {
    const exit = once(rag.child, 'exit')
    rag.child.kill()
    await exit
    assert.equal((await call('law_lookup', { topic: 'dpia' })).isError, true)
    assert.equal((await call('dpia_screen', { fields: {} })).isError, true)
  })
})
