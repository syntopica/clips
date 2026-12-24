/* The purge used to delete every conversation with a page and a raw file on
 * disk. One continued after its export passes that test, and its newer messages
 * exist nowhere but in the account.
 *
 * So the account is listed first, and the list can only make the queue shorter:
 * nothing gets into it from here. A conversation the list does not show is
 * withheld as well, because nothing then says whether the copy is complete. */

/** Split the injected queue into ids to delete and ids to leave alone. */
export async function withholdChanged(context, queue) {
  const { epochSeconds, isNewer, listConversations } = context.helpers
  const listed = new Map()
  try {
    for (const archived of [false, true])
      for (const item of await listConversations(context, archived))
        listed.set(item.id, epochSeconds(item.update_time))
  } finally {
    // The lister reports on the collector's state line, and `purge.sh` reads a
    // line that still says "listing" as a collector at work, for ever if the
    // listing failed.
    window.__cgState = 'idle: listed for the purge'
  }

  const deletable = []
  const withheld = []
  for (const { id, updated } of queue) {
    const live = listed.get(id)
    if (live === undefined) withheld.push({ id, reason: 'not listed' })
    else if (live === null) withheld.push({ id, reason: 'no update time' })
    else if (isNewer(live, updated))
      withheld.push({ id, reason: 'changed since the export' })
    else deletable.push(id)
  }
  return { deletable, withheld }
}
