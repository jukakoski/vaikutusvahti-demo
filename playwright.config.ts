import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:18183', browserName: 'chromium' },
  webServer: {
    command: 'node server/start.ts',
    url: 'http://127.0.0.1:18183',
    env: { VV_PORT: '18183', VV_PROVIDER: 'off' },
    reuseExistingServer: false,
  },
})
