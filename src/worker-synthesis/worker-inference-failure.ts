/** An inference job that produced no answer, and why. `exhausted` and
 * `interrupted` mark failures that say nothing about the clip: `exhausted` the
 * remote rungs spent, with the job parked or the local model answering a prompt
 * its window could not hold; `interrupted` a job that lost its executor, has not
 * ended, or could not be handed over. */
export type WorkerInferenceFailure = {
  failure: string
  jobId?: string
  exhausted?: true
  interrupted?: true
}
