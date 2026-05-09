import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    // The current test suite covers pure logic only, so node is fine. Switch
    // to `jsdom` (or use the `// @vitest-environment jsdom` per-file pragma)
    // when component tests are added.
    environment: 'node',
    include: ['lib/**/*.test.ts', 'tests/**/*.test.ts'],
    globals: false,
    clearMocks: true,
  },
})
