/** Say on stderr why a worker job gave its caller nothing.
 *
 * Every transport reports such a job as null, so this is the last place that
 * still knows the reason: from 2026-12-18 to 2026-12-21 both triage jobs of
 * each harvest failed as `runner_failed` and nothing in the log named them. */
export const reportUnansweredWorkerJob = (
  jobId: string,
  reason: string,
): void => {
  process.stderr.write(`worker job ${jobId} gave no answer: ${reason}\n`)
}
