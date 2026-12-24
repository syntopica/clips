/** One draft the reviewer turned down, and why.
 *
 * `reason` is the reviewer's own words, typed at the gate. It is the only part
 * of a rejection worth keeping: the diff it rejected is reproducible from the
 * clip, the judgement is not. `automatic` says a model wrote it rather than the
 * wiki's owner, and is absent in entries older than the field. */
export type Rejection = {
  at: string
  reason: string
  automatic?: boolean | undefined
}
