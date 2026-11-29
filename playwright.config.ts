import { defineConfig } from '@playwright/test'
import { randomBytes, scryptSync } from 'node:crypto'
const salt = randomBytes(16)
const passwordHash =
  salt.toString('hex') + ':' + scryptSync('fixture-interview-pass', salt, 32).toString('hex')
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:18183', browserName: 'chromium' },
  webServer: [
    {
      command: 'node --env-file-if-exists=.env.local server/start.ts',
      url: 'http://127.0.0.1:18183',
      env: { VV_PORT: '18183', VV_PROVIDER: 'off' },
      reuseExistingServer: false,
    },
    {
      command: 'node server/rag-service.ts',
      url: 'http://127.0.0.1:18186/healthz',
      env: { VV_RAG_PORT: '18186' },
      reuseExistingServer: false,
    },
    {
      command: 'next start cloud --hostname 127.0.0.1 --port 18187',
      url: 'http://127.0.0.1:18187/healthz',
      env: {
        VV_PROVIDER: 'off',
        AUTH_SECRET: randomBytes(32).toString('hex'),
        VV_PASSWORD_HASH: passwordHash,
        VV_RAG_URL: 'http://127.0.0.1:18186',
        NEXT_TELEMETRY_DISABLED: '1',
      },
      reuseExistingServer: false,
    },
  ],
})
