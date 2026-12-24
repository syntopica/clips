import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Run `work` with a new temporary directory and remove it afterwards, also when
 * it fails: it holds the prompt or the answer, and with them article titles. */
export const withScratchDirectory = async <T>(
  prefix: string,
  work: (directory: string) => Promise<T>,
): Promise<T> => {
  const directory = await mkdtemp(join(tmpdir(), prefix))
  try {
    return await work(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
