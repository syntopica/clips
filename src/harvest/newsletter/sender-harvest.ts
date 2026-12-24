import type { DatedDigestLink } from './dated-digest-link.ts'

/** What reading one sender's mail gave. */
export type SenderHarvest = {
  links: DatedDigestLink[]
  emailCount: number
  /** The dates of the messages whose body the mail store does not have. */
  missingBodies: string[]
  malformedLinks: number
}
