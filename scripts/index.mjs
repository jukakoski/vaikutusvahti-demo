import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const result = spawnSync(
  process.env.VV_PYTHON || 'python3',
  [fileURLToPath(new URL('./index-sources.py', import.meta.url))],
  { stdio: 'inherit' },
)
process.exitCode = result.status ?? 1
