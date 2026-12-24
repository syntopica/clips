import { lastLine } from '../../capture/last-line.ts'
import { currentSyntopicaConfig } from '../../config/current-syntopica-config.ts'
import type { CodexTriageResult } from './codex-triage-result.ts'
import { configuredTriageTopics } from './configured-triage-topics.ts'
import { isCodexOutOfCredits } from './is-codex-out-of-credits.ts'
import { parseTriageVerdicts } from './parse-triage-verdicts.ts'
import { reportTriageProcessFailure } from './report-triage-process-failure.ts'
import { runCodexIn } from './run-codex-in.ts'
import { triagePrompt } from './triage-prompt.ts'
import { withScratchDirectory } from './with-scratch-directory.ts'

/** One codex classification call, reporting the credit wall separately.
 *
 * Extracted from `runTriageCodex` so the fallback runner can tell "codex has no
 * credits and never will until someone pays" apart from "this batch failed",
 * which are the same `null` from the outside.
 *
 * Deliberately the opposite profile to `runCodexExec`. That one runs
 * `danger-full-access` at `xhigh` because a human approves its diff. This one
 * classifies untrusted third-party titles harvested from the open web, so it
 * runs `-s read-only` with no `--search`: a prompt-injection payload inside a
 * title reaches a process that can neither write nor reach the network. It is
 * also the cheap end of the model range, `gpt-5.5` at `low`, because the task is
 * classification over short strings and the measured run showed no benefit from
 * more.
 *
 * The scratch directory is the working root rather than the brain, so the
 * process is never pointed at the repository it feeds.
 *
 * The wall is looked for only when there are no verdicts, and never in the batch
 * that codex repeats in its output: a harvested title that quotes the message
 * would otherwise throw the answer away and move the run to another model. */
export const runCodexTriageBatch = async (
  batch: string,
): Promise<CodexTriageResult> => {
  const topics = configuredTriageTopics()
  const { message, stdout, stderr, processError } = await withScratchDirectory(
    'clips-triage-',
    async (scratch) =>
      runCodexIn(
        scratch,
        triagePrompt(batch, currentSyntopicaConfig().triageProfile, topics),
        topics,
      ),
  )
  const outOfCredits =
    parseTriageVerdicts(message).size === 0 &&
    isCodexOutOfCredits(
      stdout.replaceAll(batch, ''),
      stderr.replaceAll(batch, ''),
    )
  if (message === null)
    reportTriageProcessFailure(
      'codex',
      processError,
      outOfCredits
        ? 'the workspace is out of credits'
        : lastLine(stderr).slice(-400),
    )
  return { message, outOfCredits }
}
