/** `clips ingest` refuses a clip no pushed commit has, so that comes first. */
export const PROMOTE_NEXT_STEP =
  'commit and push the clips repository, then run `clips ingest` to synthesize them into the brain\n'
