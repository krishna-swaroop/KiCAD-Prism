import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'public/ecad-viewer.js', 'public/glyph-full.js']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
    ],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...(reactHooks.configs.recommended?.rules ?? {}),
      ...(reactRefresh.configs.vite?.rules ?? {}),
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      'react-refresh/only-export-components': 'off',
      // Server state goes through src/lib/server-state.ts (decision D21).
      'no-restricted-imports': ['error', { patterns: [{ group: ['@tanstack/*'], message: 'Use src/lib/server-state.ts (D21).' }] }],
      // Requests go through src/lib/api.ts, which renders typed errors and If-Match.
      'no-restricted-globals': ['error', { name: 'fetch', message: 'Call the API through src/lib/api.ts.' }],
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    // The transport itself, and requests that are not Prism API calls.
    files: [
      'src/lib/api.ts',
      'src/panel/lib/panel-api.ts',
      'src/lib/ecad-renderer.ts',
      'src/lib/kicad-agent-signin.ts',
      'src/components/release-studio/shared.tsx',
      '**/*.test.{ts,tsx}',
    ],
    rules: { 'no-restricted-globals': 'off' },
  },
])
