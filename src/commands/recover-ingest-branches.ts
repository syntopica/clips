import { isAncestor } from '../git/is-ancestor.ts'
import { listBranches } from '../git/list-branches.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { isApprovedTip } from '../publish/is-approved-tip.ts'
import { recoverIntegratedBranch } from './recover-integrated-branch.ts'
import { resumeApprovedBranch } from './resume-approved-branch.ts'

/** SPEC:296-303: an ingest/<clip_id> branch is a recovery journal, not
 * residue, and no model runs during recovery. Already-integrated branches are
 * cleaned up; a branch ahead of origin/main resumes publication by pushing the
 * work that was already reviewed and committed, which the approval on record
 * proves; an unapproved or diverged branch is reported and left alone. Returns
 * report lines. */
export const recoverIngestBranches = async (
  brainRepository: string,
): Promise<string[]> => {
  const report: string[] = []
  for (const branch of await listBranches(brainRepository, 'ingest/')) {
    const clipId = branch.slice('ingest/'.length)
    const tip = await resolveCommit(brainRepository, branch)
    if (await isAncestor(brainRepository, tip, 'origin/main')) {
      report.push(
        await recoverIntegratedBranch(brainRepository, branch, clipId),
      )
      continue
    }
    if (await isAncestor(brainRepository, 'origin/main', tip)) {
      if (!(await isApprovedTip(brainRepository, clipId, tip))) {
        report.push(
          `${branch}: ahead of origin/main with no approval on record, resolve by hand`,
        )
        continue
      }
      report.push(
        await resumeApprovedBranch(brainRepository, branch, clipId, tip),
      )
      continue
    }
    report.push(`${branch}: diverged from origin/main, resolve by hand`)
  }
  return report
}
