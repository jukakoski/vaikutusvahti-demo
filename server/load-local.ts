import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import type { Page } from './library.ts'
import type { Index } from './index.ts'
export async function loadLibrary(env: NodeJS.ProcessEnv): Promise<Page[]> {
  if (!env.VV_LEGAL_PDF && !env.VV_ETHICS_PDF) return []
  if (!env.VV_LEGAL_PDF || !env.VV_ETHICS_PDF) throw Error('Anna molemmat PDF-polut.')
  const { stdout } = await promisify(execFile)(
    env.VV_PYTHON || 'python3',
    [
      fileURLToPath(new URL('../scripts/read-pdf.py', import.meta.url)),
      env.VV_LEGAL_PDF,
      env.VV_ETHICS_PDF,
    ],
    { timeout: 25000, maxBuffer: 4000000 },
  )
  const pages: Page[] = JSON.parse(stdout)
  if (![1, 4].every((d) => pages.some((p) => p.doc === d && p.text.trim().length > 200)))
    throw Error('Liitteiden tekstiä ei saatu luettua.')
  return pages
}
export async function loadIndex(): Promise<Index> {
  try {
    return JSON.parse(await readFile(new URL('../.local-data/index.json', import.meta.url), 'utf8'))
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
      return JSON.parse(await readFile(new URL('./public-law.json', import.meta.url), 'utf8'))
    throw e
  }
}
