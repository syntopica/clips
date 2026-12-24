import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { exemptPage } from './exempt-page.ts'
import type { GradeRunner } from './grade-runner.ts'
import { gradeableEvidence } from './gradeable-evidence.ts'
import type { GradedPage } from './graded-page.ts'
import { pageCitedEvidence } from './page-cited-evidence.ts'
import { pageVerdict } from './page-verdict.ts'
import { pageVerificationExempt } from './page-verification-exempt.ts'
import { privateClipRefusal } from './private-clip-refusal.ts'
import { readPageToGrade } from './read-page-to-grade.ts'
import { sensitivePageRefusal } from './sensitive-page-refusal.ts'
import { sensitiveSourceRefusal } from './sensitive-source-refusal.ts'
import { ungradedPage } from './ungraded-page.ts'

/** Grade one page against the clips it cites. Every way this can come up short
 * - an unreadable page, a page citing nothing, a page whose sources are not in
 * the clip store, a codex run that failed or returned an unreadable message -
 * ends as a `failure` string rather than an exception, because the caller
 * grades a list of pages and one bad page must not lose the rest.
 *
 * A page declaring `verification: exempt` returns before any of that and costs
 * no model call. It is checked first, ahead of even the source read: the point
 * of the marker is that there is nothing to read.
 *
 * A page under a sensitive directory is refused ahead of even that, because
 * that check is about transmission rather than about grading and so must not
 * depend on the page being readable, on it citing anything, or on what its
 * frontmatter happens to say. Until 2026-09-11 nothing enforced the rule and
 * ten such pages were gradeable - which meant transmittable - including the
 * company credential table. The others were shielded only by carrying
 * `verification: exempt`, which is a statement about what can verify a page
 * and never was one about what may leave the machine. */
/* `page` is a page path, relative to the page root - see `WikiLayout`. */
export const gradePage = async (
  brainRepository: string,
  page: string,
  clips: readonly (Clip | ThinClip)[],
  runner: GradeRunner,
): Promise<GradedPage> => {
  const refusal = sensitivePageRefusal(brainRepository, page)
  if (refusal !== null) return ungradedPage(page, refusal)

  const read = await readPageToGrade(brainRepository, page)
  if (read === null) return ungradedPage(page, 'page not found')
  const { absolute, text } = read
  if (pageVerificationExempt(text)) return exemptPage(page)
  const sourceRefusal =
    sensitiveSourceRefusal(brainRepository, text) ??
    privateClipRefusal(text, clips)
  if (sourceRefusal !== null) return ungradedPage(page, sourceRefusal)

  const { cited, resolved, markers } = pageCitedEvidence(
    brainRepository,
    text,
    clips,
  )
  if (cited === 0) return ungradedPage(page, 'page cites no sources')
  const counted = {
    page,
    citedUrls: cited,
    evidenceClips: resolved,
    exempt: false,
  }
  if (markers.size === 0)
    return {
      ...counted,
      result: null,
      failure: `no evidence on disk for any of its ${String(cited)} cited sources`,
    }

  const overBudget = await gradeableEvidence(
    [...markers.keys()],
    runner.evidenceCeilingBytes,
  )
  if (overBudget !== null)
    return { ...counted, result: null, failure: overBudget }

  return {
    ...counted,
    ...(await pageVerdict(runner, brainRepository, absolute, markers)),
  }
}
