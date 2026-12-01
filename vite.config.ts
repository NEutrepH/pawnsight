import { copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * GitHub Pages has no rewrites: a deep link such as /pawnsight/games/<id> would 404.
 * Serving the app as 404.html too lets the router pick the page from the URL.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    closeBundle() {
      const dist = fileURLToPath(new URL('./dist/', import.meta.url))
      copyFileSync(dist + 'index.html', dist + '404.html')
    },
  }
}

// Locally the site lives at "/", on GitHub Pages at https://neutreph.github.io/pawnsight/
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), spaFallback()],
  base: command === 'build' || isPreview ? '/pawnsight/' : '/',
  server: { port: 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
}))
