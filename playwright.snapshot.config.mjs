import { defineConfig } from '@playwright/test';

// Separate from the default suite (slow: it starts its own Playground). Run with: npm run test:snapshot
export default defineConfig({ testDir: 'tests/snapshot', testMatch: '**/*.spec.mjs', timeout: 400_000, retries: 0, workers: 1 });
