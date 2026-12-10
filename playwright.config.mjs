import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.CW_PORT || 9400);

export default defineConfig({
  testDir: 'tests/wp',
  testMatch: '**/*.spec.mjs',
  timeout: 60_000,
  retries: 0,
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: 'npm run wp:serve',
    // Wait on stdout, not a URL: a logged-in Playground answers every cookieless request
    // with a 302 back to itself, which a URL probe follows in a tight loop.
    wait: { stdout: /WordPress is running on/ },
    reuseExistingServer: false,
    timeout: 240_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
