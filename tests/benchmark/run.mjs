// Only the checked-in synthetic input file is accepted. Reference labels are not loaded in live mode.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { makeProfile, fromProfile } from '../../src/profile.ts'
import { parseIdea } from '../../src/case.ts'
import { localResult } from '../../src/review.ts'
import { buildWorkflow } from '../../server/workflow.ts'
import { configuration } from '../../server/provider.ts'
import { fixture, jsonLines, observed, score, digest, keyed } from './score.mjs'

import { loadRun, reportFromFiles } from './report.mjs'

const [mode, dirArg, humanFile, narrativeFile] = process.argv.slice(2)
const cases = jsonLines(fixture('cases.jsonl'))
if (cases.length !== 100 || keyed(cases).size !== 100)
  throw Error('Tarvitaan 100 yksilöityä tapausta.')
for (const c of cases) parseIdea(c.idea)
if (mode === 'rules') {
  const result = score(
    jsonLines(fixture('reference.jsonl')),
    cases.map((c) => ({ id: c.id, ...observed(localResult(c.idea, c.stage)) })),
    true,
  )
  console.log(JSON.stringify(result))
} else if (mode === 'live') {
  if (!dirArg) throw Error('Anna uusi tai samaa ajoa jatkava tuloshakemisto.')
  const dir = resolve(dirArg)
  await mkdir(dir, { recursive: true })
  const config = configuration(process.env)
  if (!config) throw Error('Määritä palvelinpuolinen OPENROUTER_API_KEY.')
  const indexPath = new URL('../../server/public-law.json', import.meta.url)
  const index = JSON.parse(await readFile(indexPath, 'utf8'))
  const manifest = {
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    cases: digest(fixture('cases.jsonl')),
    index: digest(indexPath),
    model: config.model,
    reasoningEffort: config.effort,
    provider: 'amazon-bedrock/eu-west-1',
  }
  if (
    execFileSync('git', ['status', '--porcelain', '--', 'src', 'server'], {
      encoding: 'utf8',
    }).trim()
  )
    throw Error('Tallenna arviointiin vaikuttava koodi ennen ajoa.')
  const manifestPath = join(dir, 'manifest.json')
  try {
    await writeFile(manifestPath, JSON.stringify(manifest), { flag: 'wx' })
  } catch (e) {
    if (e.code !== 'EEXIST' || (await readFile(manifestPath, 'utf8')) !== JSON.stringify(manifest))
      throw Error('Tuloshakemiston ajoversio ei täsmää.', { cause: e })
  }
  let next = 0
  async function worker() {
    while (next < cases.length) {
      const c = cases[next++],
        file = join(dir, c.id + '.json')
      try {
        const prev = JSON.parse(await readFile(file, 'utf8'))
        if (prev.id !== c.id) throw Error('Tapausvirhe')
        continue
      } catch (e) {
        if (e.code !== 'ENOENT') throw e
      }
      const profile = makeProfile(c.idea),
        idea = fromProfile(profile),
        start = performance.now()
      let row
      try {
        const workflow = buildWorkflow(config, [], fetch, index, undefined, { profile })
        const run = await (
          await workflow.createRun()
        ).start({ inputData: { idea, stage: c.stage, useAI: true } })
        if (run.status !== 'success' || !run.result.ai)
          throw Error('Työnkulku ei tuottanut tarkistettua AI-arviota.')
        const { ai, indexed, findings } = run.result
        row = {
          id: c.id,
          elapsedMs: Math.round(performance.now() - start),
          actual: observed(run.result),
          ai,
          citations: indexed.filter((h) => h.topic === ai.source).map((h) => h.url),
          findingIds: findings.map((f) => f.id),
        }
      } catch {
        row = {
          id: c.id,
          elapsedMs: Math.round(performance.now() - start),
          error: 'Arvio ei valmistunut.',
        }
      }
      await writeFile(file, JSON.stringify(row) + '\n', { flag: 'wx' })
      console.log(c.id, row.error || 'valmis', row.elapsedMs)
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
} else if (mode === 'blind') {
  for (const { id, stage, idea } of cases)
    console.log(JSON.stringify({ id, stage, idea, labels: null, analysis: '', reviewer: '' }))
} else if (mode === 'blind-text') {
  for (const { id, ai } of await loadRun(dirArg, cases)) {
    if (ai)
      console.log(
        JSON.stringify({ id, analysis: ai.analysis, question: ai.question, labels: null }),
      )
  }
} else if (mode === 'report') {
  const result = await reportFromFiles(dirArg, humanFile)
  console.log(JSON.stringify(result, null, 2))
  if (!result.structured.passed || !result.narrative.passed) process.exitCode = 1
} else if (mode === 'compare') {
  if (!dirArg || !humanFile) throw Error('Anna ajohakemisto ja ihmisen täyttämä JSONL.')
  const annotations = jsonLines(humanFile)
  keyed(annotations)
  const known = keyed(cases)
  if (annotations.some((r) => !known.has(r.id))) throw Error('Tuntematon tunnus.')
  const reviewed = annotations.filter((r) => r.labels !== null)
  if (reviewed.some((r) => !r.reviewer?.trim() || !r.analysis?.trim()))
    throw Error('Kirjaa arvioija ja perustelu.')
  const reviewedIds = new Set(reviewed.map((r) => r.id))
  const rows = (await loadRun(dirArg, cases)).filter((r) => r.ai && reviewedIds.has(r.id))
  const narrative = narrativeFile ? jsonLines(narrativeFile) : null
  if (narrative && narrative.some((r) => !known.has(r.id)))
    throw Error('Tuntematon tekstiluokitus.')
  const ref = keyed(jsonLines(fixture('reference.jsonl')))
  console.log(
    JSON.stringify(
      {
        reviewed: reviewed.length,
        remaining: cases.length - reviewed.length,
        structuredVsHuman: score(
          reviewed,
          rows.map((r) => ({ id: r.id, ...r.actual })),
        ),
        narrativeVsHuman: narrative
          ? score(
              reviewed,
              narrative.filter((r) => reviewedIds.has(r.id) && rows.some((out) => out.id === r.id)),
            )
          : null,
        codexVsHuman: score(
          reviewed,
          reviewed.map((r) => ref.get(r.id)),
        ),
      },
      null,
      2,
    ),
  )
} else
  throw Error(
    'Valitse rules, live, blind, blind-text, report tai compare. Katso tests/benchmark/README.md.',
  )
