import { defineConfig } from 'vitest/config'
import path from 'node:path'

// UI-only config: identical transforms to vitest.config.ts but without the
// database global setup/teardown, so component tests never touch the test DB.
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(process.cwd()) },
  },
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    env: {
      NODE_ENV: 'test',
    },
    environment: 'node',
    include: ['tests/ui/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
    fileParallelism: false,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
    testTimeout: 20000,
    hookTimeout: 30000,
  },
})
