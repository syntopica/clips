import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** Writes named fixture files into a directory, creating it and any
 * directory a name goes into. */
export const writeTestFiles = (
  directory: string,
  files: Record<string, string>,
): void => {
  mkdirSync(directory, { recursive: true })
  for (const [name, body] of Object.entries(files)) {
    const file = join(directory, name)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, body)
  }
}
