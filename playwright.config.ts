import { defineConfig } from '@playwright/test'

const live = process.env.GAME_URL

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: live ? 1 : 3,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: live ?? 'http://127.0.0.1:4273/liv-game/',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1366, height: 768 } } },
    { name: 'phone', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    ...(process.env.CROSS_BROWSER ? [
      { name: 'firefox', use: { browserName: 'firefox' as const, viewport: { width: 1200, height: 800 } } },
      { name: 'webkit', use: {
        browserName: 'webkit' as const, viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true,
        launchOptions: { executablePath: process.env.WEBKIT_EXECUTABLE },
      } },
    ] : []),
  ],
  webServer: live ? undefined : {
    command: 'npm run preview -- --base /liv-game/ --host 127.0.0.1 --port 4273 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4273/liv-game/',
    reuseExistingServer: false,
  },
})
