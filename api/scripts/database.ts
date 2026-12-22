import { spawnSync, type StdioOptions } from 'node:child_process'

// The live database takes over this id at launch, see docs/going-live.md.
export const DATABASE_ID = '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b'

export const runD1 = (command: string, stdio: StdioOptions = 'inherit') =>
  spawnSync(`cf d1 ${command}`, { shell: true, stdio, encoding: 'utf8', maxBuffer: 1024 ** 3 })
