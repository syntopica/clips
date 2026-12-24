/** Read the account and access token from the logged-in page.
 *
 * `identity` tells one login from another: the cookie names the workspace, and
 * two personal logins can carry the same value in it. */
export async function readSession() {
  const account = (
    document.cookie.split('; ').find((c) => c.indexOf('_account=') === 0) || ''
  ).slice(9)
  const session = await (await fetch('/api/auth/session')).json()
  const token = session.accessToken

  const identity = `${account} ${session.user?.id || ''}`

  return { account, identity, token }
}
