import { defineConfig } from '@playwright/test'

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
const testBuild = 'node_modules/.cache/stukk-e2e-build'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.e2e.ts',
  outputDir: 'node_modules/.cache/stukk-e2e',
  use: {
    baseURL: 'http://127.0.0.1:4187',
    viewport: { width: 390, height: 844 },
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  webServer: {
    command: `npm run build -- --outDir ${testBuild} && npm run preview -- --outDir ${testBuild} --host 127.0.0.1 --port 4187 --strictPort --bypass-lock`,
    url: 'http://127.0.0.1:4187',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
    env: {
      VITE_SUPABASE_URL: 'https://stukk-e2e.invalid',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      VITE_AUTH_CONFIRMATION_PATH: '',
      VITE_AUTH_RECOVERY_PATH: '',
    },
  },
})
