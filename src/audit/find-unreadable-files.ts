import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { wikiDirectory } from '../layout/wiki-directory.ts'
import { ledgerRelativePath } from '../ledger/ledger-relative-path.ts'
import { readLedgerSafely } from '../ledger/read-ledger-safely.ts'
import type { AuditFinding } from './audit-finding.ts'
import { wikiPages } from './wiki-pages.ts'

/** The ledgers and pages every other check leaves out because it cannot read
 * them. Each of those checks skips such a file rather than failing, so without
 * this one a corrupt ledger or a permission problem made the audit shorter and
 * the wiki look healthier. */
export const findUnreadableFiles = async (
  brainRepository: string,
  clips: readonly (Clip | ThinClip)[],
): Promise<AuditFinding[]> => {
  const findings: AuditFinding[] = []
  const report = (subject: string, detail: string): void => {
    findings.push({ check: 'unreadable-file', subject, detail })
  }
  for (const clip of clips) {
    if (clip.kind !== 'clip') continue
    const clipId = clip.metadata.clip_id
    const read = await readLedgerSafely(brainRepository, clipId)
    if (read.kind === 'unreadable')
      report(ledgerRelativePath(clipId), read.reason)
  }
  const root = wikiDirectory(brainRepository)
  for (const page of await wikiPages(brainRepository))
    await readFile(join(root, page)).catch((error: unknown) => {
      report(page, error instanceof Error ? error.message : String(error))
    })
  return findings
}
