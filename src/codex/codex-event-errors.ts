import { parseJson } from '../clips/parse-json.ts'
import { isSyntopicaObject } from '../config/is-syntopica-object.ts'

/** What codex itself reports as failed in its `--json` event stream, one line
 * each. Only the `error` and `turn.failed` events are read: every other line
 * can carry text of the captured page, and a page that quotes the credit
 * message must not stop the run. */
export const codexEventErrors = (stdout: string): string =>
  stdout
    .split('\n')
    .flatMap((line) => {
      const event = parseJson(Buffer.from(line))
      if (!isSyntopicaObject(event)) return []
      const failure =
        event['type'] === 'error'
          ? event
          : event['type'] === 'turn.failed'
            ? event['error']
            : null
      const message = isSyntopicaObject(failure) ? failure['message'] : null
      return typeof message === 'string' ? [message] : []
    })
    .join('\n')
