/** Drain only the injected purge queue, less what the account has changed
 * since, with the configured worker pool.
 *
 * The account is listed again before every `RELIST` deletions: a whole queue
 * takes the better part of an hour, and one list at the start said nothing
 * about a conversation continued while it ran.
 *
 * `LIMIT` counts what goes to the workers. Pages of deleted conversations stay
 * on disk and in the queue, so a limit on the queue took those same ones every
 * time and never reached the next. For the same reason each list is held against
 * the whole rest of the queue, not against its next part. */
export async function runPurge(context) {
  const { queue } = context.state
  const withheld = []
  let left = context.config.LIMIT
  context.state.total = queue.length
  context.state.publish = (note) => context.helpers.publishPurge(context, note)
  context.state.cooldown = () => context.helpers.coolPurge(context)
  window.__cgPurgeWithheld = withheld
  let rest = queue
  while (rest.length > 0 && left > 0) {
    context.state.publish('listing the account')
    const checked = await context.helpers.withholdChanged(context, rest)
    withheld.push(...checked.withheld)
    context.state.queue = checked.deletable.slice(
      0,
      Math.min(left, context.config.RELIST),
    )
    const waiting = new Set(checked.deletable.slice(context.state.queue.length))
    rest = rest.filter(({ id }) => waiting.has(id))
    left -= context.state.queue.length
    context.state.cursor = 0
    await Promise.all(
      Array.from({ length: Math.max(1, context.config.WORKERS) }, () =>
        context.helpers.purgeWorker(context),
      ),
    )
  }
  window.__cgPurgeState =
    `DONE ${context.state.deleted} deleted, ${context.state.gone} already gone, ` +
    `${window.__cgPurgeFail.length} failed, ${withheld.length} withheld` +
    (left > 0 ? '' : `, stopped at the limit of ${context.config.LIMIT}`)
}
