import { runSyntopicaGit } from '../config/run-syntopica-git.ts'

/** What stops `preflightRepository` from starting an ingest in a repository
 * that has both commits, or null. Without a fetch: doctor makes no network
 * call, so this speaks about the origin last seen. */
export function publicationDifference(repository: string): string | null {
  const read = (...arguments_: string[]): string =>
    runSyntopicaGit(repository, arguments_).stdout.trim()
  const branch = read('branch', '--show-current')
  if (branch !== 'main')
    return branch === '' ? 'is on no branch' : `is on ${branch}, not main`
  return read('rev-parse', 'main') === read('rev-parse', 'origin/main')
    ? null
    : 'main differs from origin/main'
}
