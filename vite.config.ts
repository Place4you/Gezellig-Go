import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Netlify serves the site from the domain root: https://gezelliggo.netlify.app/
  base: '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Gezellig Go',
        short_name: 'Gezellig Go',
        description: 'Survival Dutch for newcomers in the Netherlands.',
        lang: 'en',
        theme_color: '#fdfcf9',
        background_color: '#fdfcf9',
        display: 'standalone',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'icon-maskable.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,mp3,png}'],
      // The 512px source favicon is kept for the owner but not worth precaching.
      globIgnores: ['favicon.png'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
    // Playwright specs are not Vitest tests (audit.spec.ts runs via playwright.audit.config.ts).
    exclude: [...configDefaults.exclude, 'tests/e2e/**', 'tests/audit.spec.ts'],
  },
})
