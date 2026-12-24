/** Ask the account once to delete a conversation.
 *
 * A network error comes back as an answer without a status, to be retried like
 * a busy server. Thrown, it ended the run's own promise while the other workers
 * went on deleting, and the state line never said DONE. */
export async function hideConversation(context, id) {
  try {
    return await fetch('/backend-api/conversation/' + id, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({ is_visible: false }),
    })
  } catch (error) {
    return { ok: false, status: 0, headers: new Headers(), note: error.message }
  }
}
