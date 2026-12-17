import { defineConfig } from '@playwright/test'
import baseConfig from './playwright.config'

// Audit-only config: the shared playwright.config.ts keeps testDir ./tests/e2e.
// This file reuses the shared settings but runs tests/audit.spec.ts.
export default defineConfig({
  ...baseConfig,
  testDir: './tests',
  testMatch: 'audit.spec.ts',
})
