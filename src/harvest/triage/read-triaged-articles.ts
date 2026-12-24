import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseTopicFile } from './parse-topic-file.ts'
import type { TriagedArticle } from './triaged-article.ts'

/** Every article a dated triage directory lists, or none when there is no such
 * directory. The two files that are not topics are its index and the user's own
 * list of what was passed on. */
export const readTriagedArticles = (directory: string): TriagedArticle[] => {
  if (!existsSync(directory)) return []
  return readdirSync(directory)
    .filter(
      (entry) =>
        entry.endsWith('.md') &&
        entry !== 'README.md' &&
        entry !== 'NOT-INGESTED.md',
    )
    .flatMap((entry) =>
      parseTopicFile(
        readFileSync(join(directory, entry), 'utf8'),
        basename(entry, '.md'),
      ),
    )
}
