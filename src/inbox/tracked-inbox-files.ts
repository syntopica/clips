import { GitFailedError } from '../git/git-failed-error.ts'
import { runGit } from '../git/run-git.ts'
import { splitNul } from '../git/split-nul.ts'

/** The files under a path of the inbox that git tracks, relative to the inbox.
 *
 * The clipper commits every file it writes, so anything else there belongs to
 * this machine: a `.DS_Store` left behind used to keep the folder of a clip
 * already handed over alive, and `git rm` then failed on it in every run. */
export const trackedInboxFiles = async (
  inbox: string,
  path: string,
): Promise<string[]> => {
  const args = ['ls-files', '-z', '--', path]
  const listed = await runGit(inbox, args)
  if (listed.exitCode !== 0)
    throw new GitFailedError(args, listed.exitCode, listed.stderr)
  return splitNul(listed.stdout)
}
