import type { SyntopicaConfig } from '../../config/syntopica-config.ts'
import { isSenderShape } from './is-sender-shape.ts'
import { readSenderPairs } from './read-sender-pairs.ts'
import type { SenderShape } from './sender-shape.ts'
import { SENDER_SHAPES } from './sender-shapes.ts'

/** Every allowlisted sender of the selected instance and the shape its mail
 * takes, so a sender cannot be allowlisted without declaring how its mail
 * carries content. See `docs/newsletter-sender-cohorts.md` in the instance for
 * how the shapes were measured. */
export function newsletterSenderShapes(
  config: SyntopicaConfig,
): ReadonlyMap<string, SenderShape> {
  const path = config.newsletterAcceptedSenders
  return new Map(
    readSenderPairs(path).map(([address, shape]) => {
      if (!isSenderShape(shape))
        throw new TypeError(
          `${path}: ${address} has the unknown shape "${shape}" (expected one of ${SENDER_SHAPES.join(', ')})`,
        )
      return [address, shape] as const
    }),
  )
}
