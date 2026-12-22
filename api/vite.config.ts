import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [cloudflare()],
  // The API sends its own CORS headers, so the dev server must not answer first.
  server: { port: 8787, strictPort: true, cors: false },
  build: {
    minify: true,
  },
})