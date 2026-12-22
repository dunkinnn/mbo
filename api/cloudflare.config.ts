import { bindings, defineConfig } from 'cf/config'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'api',
    compatibilityDate: '2026-10-06',
    entrypoint,
    env: {
      DB: bindings.d1({ id: '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b' }),
    },
  },
})