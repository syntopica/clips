import { workerEndpoint } from './worker-endpoint.ts'
import { workerErrorCode } from './worker-error-code.ts'
import { WorkerRequestError } from './worker-request-error.ts'

/** One authenticated JSON request to the worker coordinator.
 *
 * A refusal throws with the coordinator's error code, never its body, and a
 * request nobody answered throws the same error type without a status. */
export const workerRequest = async (
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<unknown> => {
  const { url, token } = workerEndpoint()
  const unanswered = (error: unknown): never => {
    const why = error instanceof Error ? error.message : String(error)
    throw new WorkerRequestError(
      `worker ${method} ${path} got no answer: ${why}`,
      null,
      error,
    )
  }
  const response = await fetch(url + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(60_000),
  }).catch(unanswered)
  const text = await response.text().catch(unanswered)
  if (!response.ok)
    throw new WorkerRequestError(
      `worker ${method} ${path} refused: ${String(response.status)} ${workerErrorCode(text)}`,
      response.status,
    )
  return text === '' ? null : (JSON.parse(text) as unknown)
}
