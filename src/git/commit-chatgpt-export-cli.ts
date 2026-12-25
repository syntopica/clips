import { commitStagedChanges } from './commit-staged-changes.ts'
import { GitCommitFailedError } from './git-commit-failed-error.ts'
import { instanceCommitMessage } from './instance-commit-message.ts'

try {
  const [repository, countText, ...paths] = process.argv.slice(2)
  const count = Number(countText)
  if (!repository || !Number.isSafeInteger(count) || count < 1)
    throw new Error(
      'usage: commit-chatgpt-export-cli.ts <repository> <positive count> [path...]',
    )
  await commitStagedChanges(
    repository,
    instanceCommitMessage({ kind: 'export-chatgpt', count }),
    paths,
  )
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  // The keeper takes the pages back out of the index after a refusal.
  process.stderr.write(
    `${error instanceof GitCommitFailedError ? error.refusal : message}\n`,
  )
  process.exitCode = 1
}
