import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { git } from './git.ts'

/** Gives a fixture repository one hook with this shell body. */
export const installHook = (
  repository: string,
  name: string,
  body: string,
): void => {
  const hooks = join(repository, '.git', 'test-hooks')
  mkdirSync(hooks, { recursive: true })
  writeFileSync(join(hooks, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 })
  git(repository, 'config', 'core.hooksPath', hooks)
}
