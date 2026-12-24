import type { SenderShape } from './sender-shape.ts'
import { SENDER_SHAPES } from './sender-shapes.ts'

/** Whether a value from the accepted-senders file is a shape. A misspelled one
 * was read as `body-content`, and the articles a digest links to were lost. */
export const isSenderShape = (value: string): value is SenderShape =>
  SENDER_SHAPES.some((shape) => shape === value)
