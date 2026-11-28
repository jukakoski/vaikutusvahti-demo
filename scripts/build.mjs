import { build } from 'esbuild'
import { cp, mkdir, rm } from 'node:fs/promises'
const output = new URL('../dist/', import.meta.url)
await rm(output, { recursive: true, force: true })
await mkdir(output)
for (const file of ['index.html', 'style.css'])
  await cp(new URL('../web/' + file, import.meta.url), new URL(file, output))
await build({
  entryPoints: ['web/app.ts'],
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  outfile: 'dist/app.js',
})
