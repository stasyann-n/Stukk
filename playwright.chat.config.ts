import { defineConfig } from '@playwright/test'

const projectUrl = process.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, '')
const allowedProject = 'https://zsissbpnlivzzluzaqmh.supabase.co'
if ((!projectUrl || (projectUrl !== allowedProject && !/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/.test(projectUrl)))
  || !process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')
  || process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
  throw new Error('Configure the dedicated chat test project or a loopback Supabase with TLS verification enabled.')
}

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
