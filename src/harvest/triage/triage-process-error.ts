/** The parts of a rejected `execFile` that say how the process ended. */
export type TriageProcessError = {
  code?: number | string | null
  signal?: string | null
}
