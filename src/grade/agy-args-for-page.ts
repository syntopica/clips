import { AGY_EVIDENCE_CEILING_BYTES } from './agy-evidence-ceiling-bytes.ts'
import { agyFileGradeArgs } from './agy-file-grade-args.ts'
import { agyGradeArgs } from './agy-grade-args.ts'
import type { AgyGradeInput } from './agy-grade-input.ts'
import { argumentCeilingBytes } from './argument-ceiling-bytes.ts'
import { gradePrompt } from './grade-prompt.ts'
import { inlineGradePrompt } from './inline-grade-prompt.ts'
import { pageClaimsText } from './page-claims-text.ts'
import { readInlineSources } from './read-inline-sources.ts'
import { withoutFrontmatter } from './without-frontmatter.ts'

/** The argv for grading one page: everything inlined, or paths to read for an
 * evidence set over the ceiling. Null when the set is under it and the system
 * still cannot pass the prompt as one argument. Handing over paths there would
 * let a model that reads captured text open any file on more pages than the
 * operator decided to accept that for. */
export const agyArgsForPage = async (
  page: AgyGradeInput,
  model: string,
  schemaPath: string,
  printTimeoutMinutes: number,
): Promise<string[] | null> => {
  const { root, pagePath, pageText, evidencePaths, evidenceBytes } = page
  if (evidenceBytes <= AGY_EVIDENCE_CEILING_BYTES) {
    const prompt = inlineGradePrompt(
      pageClaimsText(withoutFrontmatter(pageText)),
      await readInlineSources(root, page.markers),
    )
    return Buffer.byteLength(prompt, 'utf8') <= argumentCeilingBytes()
      ? agyGradeArgs(prompt, model, schemaPath, printTimeoutMinutes)
      : null
  }
  return agyFileGradeArgs(
    gradePrompt(pagePath, evidencePaths),
    model,
    schemaPath,
    printTimeoutMinutes,
  )
}
