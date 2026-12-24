import { sha256Hex } from '../promote/sha256-hex.ts'
import { slugify } from '../promote/slugify.ts'
import { collapseWhitespace } from './collapse-whitespace.ts'

/** The part of an email article's address that its subject gives. A subject
 * without a Latin letter or a digit slugs away to nothing, which made every
 * such email of a sender one article with an address that could not be
 * promoted, so it is named by a hash instead. */
export const bodySubjectSlug = (subject: string): string => {
  const slug = slugify(subject)
  return slug === ''
    ? `subject-${sha256Hex(collapseWhitespace(subject)).slice(0, 12)}`
    : slug
}
