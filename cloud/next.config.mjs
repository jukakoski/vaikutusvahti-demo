import { resolve } from 'node:path'
export default {
  ...(process.env.VV_CONTAINER === '1' && {
    output: 'standalone',
    outputFileTracingRoot: resolve(import.meta.dirname, '..'),
  }),
  env: { NEXT_PUBLIC_EDITION: 'hosted' },
  async rewrites() {
    return [{ source: '/api/mcp', destination: 'http://mcp:8081/mcp' }]
  },
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: resolve(import.meta.dirname, '..') },
  serverExternalPackages: ['@mastra/core', '@ai-sdk/openai'],
}
