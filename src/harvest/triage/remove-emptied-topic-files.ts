import { readFileSync, readdirSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'
import { topicFileHeading } from './topic-file-heading.ts'

/** Remove the topic files a rerun left without articles. Promote reads every
 * file in the directory, so an article that had moved to another topic, or had
 * been rejected there, was still captured from its old file. */
export const removeEmptiedTopicFiles = (
  directory: string,
  date: string,
  topics: readonly string[],
): void => {
  for (const entry of readdirSync(directory)) {
    const topic = basename(entry, '.md')
    if (!entry.endsWith('.md') || topics.includes(topic)) continue
    const path = join(directory, entry)
    const [heading] = readFileSync(path, 'utf8').split('\n', 1)
    if (heading === topicFileHeading(topic, date)) rmSync(path)
  }
}
