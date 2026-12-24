/** What makes one synthesis job the same job as another. */
export type WorkerSynthesisDigestInput = {
  model: string
  step: string
  prompt: string
  excluded: readonly string[]
  attempt: string
}
