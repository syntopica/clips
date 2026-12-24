import { fetchConversation } from '../collect/fetch-conversation.browser.js'
import { listConversations } from '../collect/list-conversations.browser.js'
import { coolPurge } from '../purge/cool-purge.browser.js'
import { hideConversation } from '../purge/hide-conversation.browser.js'
import { publishPurge } from '../purge/publish-purge.browser.js'
import { purgeWorker } from '../purge/purge-worker.browser.js'
import { readPurgeOptions } from '../purge/read-purge-options.browser.js'
import { removeConversation } from '../purge/remove-conversation.browser.js'
import { runPurge } from '../purge/run-purge.browser.js'
import { withholdChanged } from '../purge/withhold-changed.browser.js'
import { epochSeconds } from '../shared/epoch-seconds.js'
import { isNewer } from '../shared/is-newer.js'
import { readSession } from '../shared/read-session.browser.js'
import { retryDelay } from '../shared/retry-delay.js'
import { serializePageCall } from '../shared/serialize-page-call.js'
import { purgeConversations } from './purge-conversations.browser.js'

/** Build the existing browser HTTP client for injection into the page. */
export function buildPurgeScript() {
  return serializePageCall(purgeConversations, {
    retryDelay,
    epochSeconds,
    isNewer,
    fetchConversation,
    listConversations,
    withholdChanged,
    readSession,
    readPurgeOptions,
    publishPurge,
    coolPurge,
    hideConversation,
    removeConversation,
    purgeWorker,
    runPurge,
  })
}
