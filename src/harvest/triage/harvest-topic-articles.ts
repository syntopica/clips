import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { configuredTriageTopics } from './configured-triage-topics.ts'
import { parseTopicFile } from './parse-topic-file.ts'
import { topicFileHeading } from './topic-file-heading.ts'
import type { TriagedArticle } from './triaged-article.ts'

/** What earlier runs of `date` listed, from the files the harvest writes: those
 * with its heading, and those named after a topic whose heading was edited.
 *
 * A list the user made in the same directory is not one of them. Read as one,
 * it came back as a topic, and the file was written over with a harvest page. */
export const harvestTopicArticles = (
  directory: string,
  date: string,
): TriagedArticle[] => {
  if (!existsSync(directory)) return []
  return readdirSync(directory)
    .filter((entry) => entry.endsWith('.md') && entry !== 'README.md')
    .flatMap((entry) => {
      const topic = basename(entry, '.md')
      const text = readFileSync(join(directory, entry), 'utf8')
      const [heading] = text.split('\n', 1)
      return heading === topicFileHeading(topic, date) ||
        configuredTriageTopics().includes(topic)
        ? parseTopicFile(text, topic)
        : []
    })
}
