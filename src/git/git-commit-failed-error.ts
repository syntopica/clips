import { GitFailedError } from './git-failed-error.ts'
import type { GitResult } from './git-result.ts'

export class GitCommitFailedError extends GitFailedError {
  /** The failure without the advice about the index, for a caller that has taken
   * its staged changes back. */
  readonly refusal: string

  constructor(repository: string, message: string, result: GitResult) {
    super(['commit', '-q', '-m', message], result.exitCode, result.stderr)
    this.name = 'GitCommitFailedError'
    this.refusal =
      `git commit exited ${String(result.exitCode)} in ${repository}\n` +
      `Attempted commit message:\n${message}\n` +
      `Git/hook refusal:\n${result.stdout}${result.stderr}`
    this.message =
      `${this.refusal}\n` +
      'Changes are staged but uncommitted; ' +
      'inspect the index and resolve the refusal before retrying'
  }
}
