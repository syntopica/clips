import { chmodSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { temporaryDir } from './temporary-dir.ts'

/** A directory holding a shell script named `command`, to put first in PATH in
 * place of a CLI no test may call. */
export const fakeCommand = (command: string, script: string): string => {
  const directory = temporaryDir('clips-fake-command-')
  const file = join(directory, command)
  writeFileSync(file, `#!/bin/sh\n${script}\n`)
  chmodSync(file, 0o755)
  return directory
}
