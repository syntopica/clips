"""Run a ChatGPT page script in node, against a stand-in account."""

import json
import subprocess
from pathlib import Path
from typing import Any

from tests.chatgpt_tools_tools import TOOLS

# The page scripts reach the outside only through these globals. Timers fire at
# once: the pauses between requests are the pace of the real endpoint.
HARNESS = """
const [builderPath, builder, input] = process.argv.slice(1)
const { globals, lists } = JSON.parse(input)
const requests = []
globalThis.window = globalThis
Object.assign(globalThis, globals)
globalThis.document = { cookie: '_account=a' }
globalThis.setTimeout = (run) => { queueMicrotask(run); return 0 }
globalThis.fetch = async (path, options = {}) => {
  requests.push((options.method || 'GET') + ' ' + path)
  if ((globals.dropped ??= {})[path]-- > 0) throw new TypeError('Failed to fetch')
  const answer = path.includes('/auth/session') ? { accessToken: 't', user: { id: 'u' } }
    : path.includes('is_archived=false') ? { items: lists.length > 1 ? lists.shift() : lists[0] }
    : path.includes('is_archived=true') ? { items: [] }
    : { title: 'fetched' }
  if (answer.items === null) return { ok: false, status: 500, json: async () => ({}) }
  return { ok: true, status: 200, json: async () => answer }
}
const page = await import(builderPath)
await (0, eval)(page[builder]().replace(/^;/, ''))
console.log(JSON.stringify({
  requests,
  collector: window.__cgState,
  purge: window.__cgPurgeState,
  withheld: window.__cgPurgeWithheld,
  failed: window.__cgPurgeFail,
  payloads: (window.__cgVault || []).map((entry) => entry.json),
  vault: (window.__cgVault || []).map((entry) => entry.name),
}))
"""


def chatgpt_page_run(
    script: Path, builder: str, window: dict[str, Any], *lists: list[dict[str, Any]] | None
) -> dict[str, Any]:
    """What the script asked the account for, and the state it left in the page.

    `lists` are the account's answers to one listing after another, the last one
    repeated; None is a listing that fails. `dropped` in `window` says how many
    requests to a path end in a network error.
    """
    result = subprocess.run(
        [
            "node",
            "--input-type=module",
            "--eval",
            HARNESS,
            str(TOOLS / script),
            builder,
            json.dumps({"globals": window, "lists": lists}),
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    report: dict[str, Any] = json.loads(result.stdout)
    return report
