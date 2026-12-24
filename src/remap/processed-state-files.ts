import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

export const processedStateFiles = async (
  archive: string,
): Promise<readonly string[]> => {
  const names = await readdir(join(archive, 'clips', 'processed'), {
    recursive: true,
  })
  return names
    .filter((name) => name.split('/').at(-1) === 'state.json')
    .map((name) => join(archive, 'clips', 'processed', name))
    .sort((left, right) => left.localeCompare(right))
}
