/** `reserveBytes` is room the answer needs inside the model's window beyond the
 * prompt itself. `attempt` separates two runs that ask the same prompt on
 * purpose, and is left out when a rerun should collect the first one's answer. */
export type WorkerInferenceOptions = {
  reserveBytes: number
  attempt?: string
}
