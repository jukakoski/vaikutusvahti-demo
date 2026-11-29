import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import globals from 'globals'
export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      '.local-data/**',
      '.venv/**',
      'dist/**',
      'dist-local/**',
      '.next/**',
      'cloud/.next/**',
      'cloud/next-env.d.ts',
      'next-env.d.ts',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { languageOptions: { globals: globals.node } },
  { files: ['components/**', 'app/**'], languageOptions: { globals: globals.browser } },
)
