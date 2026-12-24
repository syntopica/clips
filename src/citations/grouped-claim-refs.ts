import { pageProse } from './page-prose.ts'

/** Every bracket in a page's prose that groups several markers, as written:
 * `[S1, S2]`, `[S3; S4]`, `[S7-S9]`, `[S1 and OWN]`.
 *
 * No reader of markers matches one, so the numbers in it were never checked,
 * linked or used to ground a quotation. Only a bracket made wholly of markers
 * counts, and one that is the text of a link to somewhere else is not a
 * citation. */
export const groupedClaimRefs = (page: string): readonly string[] => [
  ...new Set(
    [
      ...pageProse(page).matchAll(
        /\[(?:S\d+|SNEW|OWN)(?:(?:\s*(?:[,;/&+–—-]|and)\s*|\s+)(?:S\d+|SNEW|OWN|\d{1,3}))+\](?!\((?!#sources\)))/gu,
      ),
    ].map(([text]) => text),
  ),
]
