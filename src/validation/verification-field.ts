/** A page's `verification:` field as written, whitespace collapsed, or the
 * empty string when it has none.
 *
 * Looser than `pageVerificationExempt`, which reads only the plain spelling:
 * this reads the draft before prettier does, and prettier rewrites the others
 * (`verification : exempt`, an explicit `? key`, a value on the next line, a
 * lone carriage return for a line break) into it. */
export const verificationField = (page: string): string => {
  const lines = page.split(/\r\n?|\n/u)
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  const field: string[] = []
  let inside = false
  for (const line of lines.slice(1, Math.max(end, 1))) {
    if (/^(?:\?\s*)?["']?verification["']?\s*(?::|$)/u.test(line)) inside = true
    else if (/^[^\s:]/u.test(line)) inside = false
    if (inside) field.push(line)
  }
  return field.join(' ').replace(/\s+/gu, ' ').trim()
}
