/** Drain only the injected purge queue, less what the account has changed
 * since, with the configured worker pool.
 *
 * The account is listed again before every `RELIST` deletions: a whole queue
 * takes the better part of an hour, and one list at the start said nothing
 * about a conversation continued while it ran. */
export async function runPurge(context) {
  const { queue } = context.state
  const withheld = []
  context.state.total = queue.length
  context.state.publish = (note) => context.helpers.publishPurge(context, note)
  context.state.cooldown = () => context.helpers.coolPurge(context)
  window.__cgPurgeWithheld = withheld
  for (let start = 0; start < queue.length; start += context.config.RELIST) {
    context.state.publish('listing the account')
    const checked = await context.helpers.withholdChanged(
      context,
      queue.slice(start, start + context.config.RELIST),
    )
    withheld.push(...checked.withheld)
    context.state.queue = checked.deletable
    context.state.cursor = 0
    await Promise.all(
      Array.from({ length: Math.max(1, context.config.WORKERS) }, () =>
        context.helpers.purgeWorker(context),
      ),
    )
  }
  window.__cgPurgeState =
    `DONE ${context.state.deleted} deleted, ${context.state.gone} already gone, ` +
    `${window.__cgPurgeFail.length} failed, ${withheld.length} withheld`
}
