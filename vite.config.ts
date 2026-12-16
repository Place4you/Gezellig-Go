import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// The GitHub Pages base path ("/Gezellig-Go/") and hash routing are set up
// in T20/T44, not here.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
  },
})
