import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { currentWikiLayout } from '../layout/current-wiki-layout.ts'
import { readLedgerSafely } from './read-ledger-safely.ts'

/** Every model the ledgers name as having written a page, by the page's
 * repository path. A ledger that cannot be read names nobody, and says so:
 * its author goes unchecked. */
export const recordedPageAuthors = async (
  brainRepository: string,
): Promise<ReadonlyMap<string, readonly string[]>> => {
  const authors = new Map<string, readonly string[]>()
  const directory = join(brainRepository, currentWikiLayout().ledger, 'clips')
  const names = await readdir(directory).catch((): string[] => [])
  for (const name of names.filter((entry) => entry.endsWith('.json'))) {
    const clipId = name.replace(/\.json$/u, '')
    const read = await readLedgerSafely(brainRepository, clipId)
    if (read.kind === 'unreadable')
      process.stderr.write(
        `${name}: ${read.reason}; who wrote its pages is unknown\n`,
      )
    if (read.kind !== 'readable') continue
    const { pagesTouched, synthesizer } = read.ledger
    for (const page of pagesTouched)
      authors.set(page, [
        ...new Set([...(authors.get(page) ?? []), synthesizer.model]),
      ])
  }
  return authors
}
