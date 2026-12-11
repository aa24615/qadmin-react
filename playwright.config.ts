import { defineConfig, devices } from '@playwright/test';

const address = 'http://127.0.0.1:4176';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: address,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm exec vite build --outDir .qadmin-e2e && pnpm exec vite preview --outDir .qadmin-e2e --host 127.0.0.1 --port 4176 --strictPort',
    url: address,
    env: { VITE_API_BASE_URL: '' },
    timeout: 60_000,
  },
});
