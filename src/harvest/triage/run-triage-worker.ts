import { createHash } from 'node:crypto'
import { currentSyntopicaConfig } from '../../config/current-syntopica-config.ts'
import { awaitWorkerOutput } from '../../worker/await-worker-output.ts'
import { workerModel } from '../../worker/worker-model.ts'
import type { WorkerTiming } from '../../worker/worker-timing.ts'
import { configuredTriageTopics } from './configured-triage-topics.ts'
import { submitTriageJob } from './submit-triage-job.ts'
import { triageOutputSchema } from './triage-output-schema.ts'
import { triagePrompt } from './triage-prompt.ts'
import type { TriageRunner } from './triage-runner.ts'

/** Triage as an inference job on the worker queue, so bulk classification runs
 * on the owner's own model through the one process that arbitrates it, rather
 * than spending agy or codex quota.
 *
 * Same prompt and schema as the other transports; the schema goes to the model
 * server as its output format and the coordinator validates the answer against
 * it. The job is `personal` because the prompt carries the instance's triage
 * profile, which keeps it on local executors on the owner's machines. It is
 * also the strongest boundary this stage has had against an injected title: a
 * chat call with no tools at all.
 *
 * The model is the one the instance's worker pins, or `CLIPS_WORKER_MODEL`
 * where it pins several; the worker runs nothing else.
 * The queue name is this engine's, and the instance grants it to a producer.
 *
 * `waitMs` covers a queue that is not reached at once - the node yields to its
 * user and to memory pressure. When it runs out, or the coordinator does not
 * take the job, the batch degrades to
 * `review`, and a rerun collects the same job by its key. */
export const workerTriageRunner = (
  timing: WorkerTiming,
  environ: NodeJS.ProcessEnv = process.env,
): TriageRunner => ({
  run: async (batch) => {
    const model = workerModel(environ)
    const topics = configuredTriageTopics()
    const prompt = triagePrompt(
      batch,
      currentSyntopicaConfig().triageProfile,
      topics,
    )
    const digest = createHash('sha256')
      .update(`${model}\n${prompt}`)
      .digest('hex')
    const jobId = await submitTriageJob('clips.triage', {
      contract: 1,
      kind: 'inference',
      idempotency_key: `triage:${digest}`,
      priority: 50,
      privacy: 'personal',
      max_attempts: 2,
      requirements: { capability: 'chat.json', models: [model] },
      input: {
        messages: [{ role: 'user', content: prompt }],
        schema: triageOutputSchema(topics),
        options: { temperature: 0 },
      },
    })
    return jobId === null ? null : awaitWorkerOutput(jobId, timing)
  },
})
