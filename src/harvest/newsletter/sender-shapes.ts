import type { SenderShape } from './sender-shape.ts'

/** Every shape the accepted-senders file may give a sender. */
export const SENDER_SHAPES: readonly SenderShape[] = [
  'digest-links',
  'body-content',
]
