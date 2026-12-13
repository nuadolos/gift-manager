import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: 'http://127.0.0.1:43871/gift-manager/',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: 'телефон', use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
    { name: 'десктоп', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 43871 --strictPort --base /gift-manager/',
    url: 'http://127.0.0.1:43871/gift-manager/',
    reuseExistingServer: !process.env.CI,
  },
})
