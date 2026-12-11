import { defineConfig } from '@playwright/test'

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE

export default defineConfig({
  testDir: 'tests',
  testMatch: 'direct-chat.live.ts',
  outputDir: 'node_modules/.cache/stukk-chat-e2e',
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:4188',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4188 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4188/auth-test.html',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
  },
})
