import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildTopicFile } from './build-topic-file.ts'
import { buildTriageIndex } from './build-triage-index.ts'
import { harvestTopicArticles } from './harvest-topic-articles.ts'
import { mergeTriagedArticles } from './merge-triaged-articles.ts'
import { readGoneUrls } from './read-gone-urls.ts'
import { removeEmptiedTopicFiles } from './remove-emptied-topic-files.ts'
import { triageOutputPath } from './triage-output-path.ts'
import type { TriageOutputRequest } from './triage-output-request.ts'
import { triagedTopics } from './triaged-topics.ts'

/** Write a triage run to disk and return the directory it landed in.
 *
 * This is the step the deletion rule hangs off: mail is only moved to Trash
 * after this has returned, so a crash mid-run leaves the mail in place and
 * nothing is lost.
 *
 * A second run on the same date adds to the first. Replacing it let a run over
 * the reading list alone erase the newsletter articles and their ticks, which
 * no later sweep reads again.
 * SPEC: docs/superpowers/specs/2026-07-29-newsletter-harvest-design.md */
export const writeTriageOutput = (request: TriageOutputRequest): string => {
  const directory = triageOutputPath(request.brainRepository, request.date)
  // Read before writing: a re-run replaces every topic file, and the ticks and
  // the hand-applied `[gone-410]` markers only exist in those files.
  const goneUrls = readGoneUrls(directory)
  const earlier = harvestTopicArticles(directory, request.date)
  const articles = mergeTriagedArticles(earlier, request.articles)
  mkdirSync(directory, { recursive: true })
  for (const topic of triagedTopics(articles)) {
    const rows = articles.filter((article) => article.topic === topic)
    writeFileSync(
      join(directory, `${topic}.md`),
      buildTopicFile(topic, request.date, rows, goneUrls),
      'utf8',
    )
  }
  removeEmptiedTopicFiles(directory, request.date, triagedTopics(articles))
  writeFileSync(
    join(directory, 'README.md'),
    buildTriageIndex({
      ...request,
      articles,
      carried: articles.length - request.articles.length,
    }),
    'utf8',
  )
  return directory
}
