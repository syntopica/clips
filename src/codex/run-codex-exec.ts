import { execFile } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { readCodexMessage } from '../grade/read-codex-message.ts'
import { withScratchDirectory } from '../harvest/with-scratch-directory.ts'
import { parseCodexUsage } from '../runs/parse-codex-usage.ts'
import { codexEventErrors } from './codex-event-errors.ts'
import { codexExecArguments } from './codex-exec-arguments.ts'
import type { CodexExecFailure } from './codex-exec-failure.ts'
import { CODEX_OUTPUT_SCHEMA } from './codex-output-schema.ts'
import type { CodexRunner } from './codex-runner.ts'

/** The real codex invocation, at the full capability the operator asked for
 * on 2026-07-28 ("activalo a full power"): `-s danger-full-access` (no
 * sandbox at all - reads, writes and command network are all open) plus
 * `--search` for live web lookups, and reasoning forced to xhigh. The brain
 * is still protected downstream - only validated worktree paths are ever
 * staged, and a person or, under `--auto-review`, a second model approves
 * every diff - but nothing constrains what the codex process itself can touch
 * or transmit; that is the recorded override.
 * `exec` is non-interactive by design, so no approval flag exists or is
 * needed; stdin is closed up front (codex blocks reading it otherwise).
 * Timeout is 20 minutes - doubled from the spec's table for search-enabled
 * xhigh runs - delivered as SIGKILL so a hung run cannot outlive the
 * pipeline.
 *
 * `--json` puts the event stream on stdout, which is read for the token usage
 * of each completed turn and for the errors codex reports there, on exit 0 too;
 * the verdict still comes from `-o`. */
export const runCodexExec: CodexRunner = {
  run: async (worktree, prompt) =>
    withScratchDirectory('codex-ingest-', async (scratch) => {
      const schemaPath = join(scratch, 'output-schema.json')
      const lastMessagePath = join(scratch, 'last-message.txt')
      await writeFile(schemaPath, JSON.stringify(CODEX_OUTPUT_SCHEMA))
      const pending = promisify(execFile)(
        'codex',
        codexExecArguments({ prompt, worktree, schemaPath, lastMessagePath }),
        {
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
          timeout: 20 * 60 * 1000,
          killSignal: 'SIGKILL',
        },
      )
      // codex exec blocks reading stdin unless it is closed up front - the
      // documented `< /dev/null` behavior, done here by ending the pipe.
      pending.child.stdin?.end()
      const run: CodexExecFailure = await pending.then(
        (output) => ({ ...output, code: 0 }),
        (error: unknown) => error as CodexExecFailure,
      )
      const stdout = run.stdout ?? ''
      const lastMessage = await readCodexMessage(lastMessagePath)
      return {
        exitCode: run.code ?? 1,
        lastMessage,
        stderrTail:
          run.code === 0 && lastMessage !== null
            ? ''
            : `${run.stderr ?? ''}\n${codexEventErrors(stdout)}`
                .trim()
                .slice(-2000),
        usage: parseCodexUsage(stdout),
      }
    }),
}
