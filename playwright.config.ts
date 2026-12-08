import { defineConfig } from '@playwright/test';

const baseURL = process.env.HUMANITY_BASE_URL ?? 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  timeout: 90000,
  use: {
    baseURL,
    channel: 'msedge',
    reducedMotion: 'reduce',
  },
  webServer: process.env.HUMANITY_BASE_URL
    ? undefined
    : {
        command: 'npm run preview -- --port 4173 --strictPort',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: true,
        timeout: 30000,
      },
});
