import { resolve } from 'node:path'
export default {
  env: { NEXT_PUBLIC_EDITION: 'hosted' },
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: resolve(import.meta.dirname, '..') },
  serverExternalPackages: ['@mastra/core', '@ai-sdk/openai'],
}
