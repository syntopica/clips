import { InvalidSyntopicaConfigError } from '../config/invalid-syntopica-config-error.ts'

/** The host name on one line of the sensitive domains file, or `null` when the
 * line has none. Anything else is refused: `https://example.com` and
 * `*.example.com` match no site, so the clips they were written to hold back
 * went to the synthesis model and nothing said so. */
export const sensitiveDomainEntry = (
  line: string,
  number: number,
): string | null => {
  const entry = (line.split('#')[0] ?? '').trim().toLowerCase()
  if (entry === '') return null
  if (/^[\da-z-]+(?:\.[\da-z-]+)+$/u.test(entry)) return entry
  throw new InvalidSyntopicaConfigError(
    `sensitive-domains.txt, line ${String(number)}: not a host name: ${entry}`,
  )
}
