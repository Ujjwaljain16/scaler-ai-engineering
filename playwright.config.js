import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './test/browser',
  workers: 1,
  use: { channel: 'chrome', headless: true, viewport: { width: 1280, height: 900 } },
  webServer: {
    command: 'node scripts/browser-server.js',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
