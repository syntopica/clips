import { expect, it } from 'vitest'
import { parseCodexOutput } from '../codex/parse-codex-output.ts'
import { parseWorkerSelection } from './parse-worker-selection.ts'
import { parseWorkerWriting } from './parse-worker-writing.ts'

const reason = 'x'.repeat(2500)

it('keeps an answer whose reason is too long, and cuts the reason', () => {
  const answer = JSON.stringify({ pages: [], needs_claude: false, reason })

  expect(parseWorkerSelection(answer)?.reason).toHaveLength(2000)
  expect(parseWorkerWriting(answer)?.reason).toHaveLength(2000)
  expect(
    parseCodexOutput(
      JSON.stringify({ pages_touched: [], needs_claude: false, reason }),
    )?.reason,
  ).toHaveLength(2000)
})
