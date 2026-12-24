/* Listing is 21 requests against the same rate-limited endpoint the fetch
 * loop needs, and a resume that re-lists spends its budget before reaching
 * a single conversation. So a resume gets the queue `run.sh` already holds:
 * the saved index minus what is on disk.
 *
 * An injected queue is obeyed even when it is empty. Reading an empty one as a
 * cold start fetched the whole account again once nothing was left to do. */

/** Reuse the injected queue, or list both sets and keep what changed. */
export async function loadSummaries(context) {
  if (Array.isArray(window.__cgQueue)) return window.__cgQueue
  const summaries = [
    ...(await context.helpers.listConversations(context, false)),
    ...(await context.helpers.listConversations(context, true)),
  ]
  context.helpers.emitPayload(context, 'chatgpt-index.json', {
    account: context.identity,
    summaries,
  })
  return context.helpers.changedSinceExport(context, summaries)
}
