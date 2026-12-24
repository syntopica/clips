import { linesOutsideCodeFences } from '../audit/lines-outside-code-fences.ts'
import { withoutInlineCode } from '../audit/without-inline-code.ts'
import { pageClaimsText } from '../grade/page-claims-text.ts'
import { withoutFrontmatter } from '../grade/without-frontmatter.ts'

/** The part of a page where a claim marker cites something: no frontmatter, no
 * `## Sources` section, no fenced block and no code span. See `pageClaimRefs`
 * for what each of the four once reported. */
export const pageProse = (page: string): string =>
  linesOutsideCodeFences(pageClaimsText(withoutFrontmatter(page)))
    .map(([, line]) => withoutInlineCode(line))
    .join('\n')
