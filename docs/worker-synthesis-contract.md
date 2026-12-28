# Worker synthesis contract

`CLIPS_SYNTHESIS_RUNNER=worker` (or `runners.synthesis: "worker"`) sends each
clip to the instance's worker instead of an agent CLI. This page is what the
worker has to provide for that to run, written for whoever maintains the worker
and its instance configuration. The engine side is in `src/worker-synthesis/`.

## What the engine sends

Two `inference` jobs per clip, contract v1, on one queue:

| Field          | Value                                                                    |
| -------------- | ------------------------------------------------------------------------ |
| `kind`         | `inference`                                                              |
| `queue`        | `clips.synthesis`                                                        |
| `privacy`      | `personal` - the prompt carries the wiki's own index and pages           |
| `priority`     | `45`                                                                     |
| `max_attempts` | `2`                                                                      |
| `requirements` | `{"capability": "chat.json", "models": ["<the worker's pinned model>"]}` |
| `input`        | `{"messages": [{"role": "user", "content": <prompt>}], "schema": {...}}` |
| key            | `synthesis-select:<sha256>` then `synthesis-write:<sha256>`              |

The model is `CLIPS_WORKER_MODEL`, else the single model `worker/config.json`
pins, the same resolution triage uses. Nothing else is new in the job shape: it
is the shape `clips.triage` already sends, on another queue.

1. **select** - the clip and the wiki index; the answer names at most two
   existing pages the clip belongs in. Schema:
   `{pages: string[] (max 2), needs_claude: boolean, reason: string}`.
2. **write** - the clip, those pages whole and every page path; the answer is
   the complete text of each new page, and for a page it was shown only the
   frontmatter and the sections it changes. The engine applies those to the page
   on disk, so a section the answer leaves out is kept. Schema:
   `{pages: [{path, content}] (max 3), needs_claude: boolean, reason: string}`.

Pages in the sensitive directories (`business/`, `personal/`, `people/`) take no
part in either pass, whatever the queue's privacy class allows: their index
entries and page names are left out of both prompts, and one that is named
anyway is not read. A clip whose only chosen pages are there escalates with
nothing sent. This is the rule `docs/boundary-decision.md` states for every
transport.

The model gets no tools. The engine writes the returned pages into the ingest
worktree itself, refusing any path outside the configured page directories, a
path that is not a normalised relative `.md` path, and any existing page the
model was not shown; then the hard validator runs as it does for every
transport.

The worker masks what looks like a credential in every prompt, and a year after
the word "code" ("Claude Code ... 2026") matches its one-time-code pattern, so
the model reads `[REDACTED]` and copies it. Before writing, the engine puts the
real text back by the words around the mask: any word from the committed page,
only a year from the clip. An answer holding a mask that neither resolves to a
single value is refused with the reason, so no mask reaches a page.

## What the engine needs back

- The ordinary v1 result row, with `output.json` (or `output.text` holding the
  JSON) matching the job's schema.
- **`executor.provider` and `executor.model` on every output row.** The page's
  author is recorded as `worker:<provider>/<model>` from that field, and the
  author/verifier guard reads the provider back: `ollama` and `local-cpu` are
  the `local` grade tier, `codex`, `cursor` and `agy` their own tiers. A row
  without an executor is recorded as `worker:unreported`, which refuses every
  grade tier.
- `models.<model>.num_ctx` in `worker/config.json`. The engine reads it to
  refuse a prompt the window cannot hold (at three bytes a token, with room for
  the answer) before submitting; without it nothing is refused up front.

## What the worker has to add

A coordinator that has not granted the queue answers `POST /v1/jobs` with
`403 queue_not_granted`. The instance configuration needs, in
`worker/config.json`:

```json
"queues": {
  "clips.synthesis": { "run_when": "active_ok", "max_outstanding": 20 }
},
"producers": {
  "clips": ["clips.triage", "clips.refine", "clips.grade", "clips.synthesis"]
}
```

No profile: it is inference, not a task, so the pinned local model serves it.
`active_ok` matches `clips.triage`; `idle` is the alternative if a large model
writing pages while the owner works costs too much.

## Limits of a local model

A local model may write a new page that nothing links to, or rewrite a page it
was never shown. The validator or the engine refuses it, the clip is routed and
nothing is published.

The worker, and not an agent CLI, is the route to a local Ollama server because
a request that does not pin `num_ctx` can make Ollama size the runner to the
model's full context, which reloads the model for every other client. The
OpenAI-compatible endpoint has no way to pin `num_ctx`. The worker sends the
pinned `num_ctx` on every job.
