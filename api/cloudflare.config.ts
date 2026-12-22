import { bindings, defineConfig, triggers } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'mbo',
    compatibilityDate: '2026-10-06',
    entrypoint,
    // Serves the website from the same address, which the owner's login cookie needs.
    assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
    // Checks for unpaid orders every 5 minutes.
    triggers: [triggers.scheduled({ schedule: '*/5 * * * *' })],
    env: {
      DB: bindings.d1({ id: '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b' }),
      // Keeps receipt screenshots private, so only the owner's pages can open them.
      FILES: bindings.r2({ name: 'mbo-files' }),
    },
  },
})