# From a reading list to a wiki

The [README example](../README.md#catch-a-wrong-quote) checks a page against a
local file. A full import has a few more steps. You collect source text, choose
what to keep, review a draft and publish the result to Git. You can ask a second
model to check the published claims.

## Set up your data directory

Follow the
[hub setup guide](https://github.com/syntopica/syntopica/blob/main/AGENTS.md)
with both brain and clips selected. The hub's initialization step creates the
data repository and writes `syntopica.config.json`. Keep your pages, archive and
local scripts in your data directory. Keep both engine checkouts separate from
the data in Git.

The [example configuration](../schema/syntopica.config.example.json) uses
sibling checkouts. The hub layout puts the checkouts under `engines/`. Both
layouts need three distinct Git roots for the data, brain and clips. The archive
must exist inside the data directory. Clips loads the
[schema from brain](https://github.com/syntopica/brain/blob/main/schema/syntopica-config.schema.json)
and reads any local overrides in `syntopica.local.json`.

Neither the hub nor pnpm adds a `clips` executable to your PATH. In the hub
layout the launcher is `engines/clips/clips.sh`. It keeps your working
directory. Put `--data "$PWD"` before the command when you are in the data
directory. An explicit `--data` directory takes priority over `SYNTOPICA_DATA`.
Without either, Clips looks up from the current directory for the nearest
`syntopica.config.json` and stops at a Git boundary.

For example, from the directory where you ran the README example, you can
inspect the archive and preview an import.

```console
$ syntopica-clips/clips.sh --data demo status

0 clips, 0 inconsistent, 0 unreadable
$ syntopica-clips/clips.sh --data demo ingest --dry-run
synthesizer: interactive (runners.synthesis unset)
no clips to ingest; nothing was ingested
```

The newsletter in that example is a local source file. The clip archive is
empty. The example creates only the paths the audit needs, so `doctor` reports
missing paths for a full setup.

## Choose a source

A clip holds the URL, extracted text and capture metadata. Clips keeps capture
state separately from the text. The following names are commands for the
launcher.

| Command             | What it reads and writes                                                                                                                                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pull`              | Clones or fast-forwards the browser extension's Git inbox. It pushes new clips to the archive before removing confirmed copies from the inbox and pushing that change. Set `clips.inbox` and, for the first clone, `clips.inboxRepositoryUrl`. |
| `drain`             | Reads the phone shortcut's inbox from `capture.origin` using `CAPTURE_TOKEN`, saves captures and updates the service. Its `--dry-run` still requests the inbox list.                                                                           |
| `harvest`           | Reads newsletters or saved Medium articles. A model sorts titles and words from URLs into topics. You get dated Markdown lists under `inbox/newsletter-triage/` in the wiki.                                                                   |
| `harvest --promote` | Reads the entries you checked in a list and saves new clips. Use `--date` to choose a run and `--capture-all` to include unchecked entries. Promotion has no dry run.                                                                          |

For newsletters, set the sender lists, `newsletter.triageProfile` and
`newsletter.triageTopics`. Choose `newsletter` or `medium-list` with `--source`
to limit collection. A harvest dry run stops before classification, after
reading the sources. The newsletter reader depends on the local database of one
macOS mail client and has no adapter for others. Even promotion from a
newsletter can read Chrome cookies through macOS Keychain when the batch
contains web links. A batch of message bodies alone skips that step.

The optional Python adapter
[screen_pending.py](../tools/capture/screen_pending.py) asks a model to read the
captured text and assess its value for the wiki. Each classification run has its
own record. A later verdict can change what the next import selects without
erasing the old decision. A model cannot demote a clip you explicitly selected
in harvest.

## Prepare to publish

Use two private repositories on a Git host you choose. The wiki repository is
the data root containing `brain.pages`. The archive at `clips.archive` needs its
own Git repository for the articles behind your pages. Keep the nested archive
out of the parent repository's tracked files.

1. Initialize each repository that does not exist yet. Use a branch named
   `main`.
2. Review the files for each repository and make a first commit. Include the
   wiki configuration and the source files you want to keep. Keep credentials
   and machine-specific settings out.
3. Give each repository its own writable `origin` and push its `main` branch.
   The engine does not create remote repositories for you.
4. Commit and push new pending clips after promotion or draining. Even a preview
   checks for untracked or newly staged files under `clips/pending/` in the
   archive.

The `doctor` report checks paths, repositories and executables. A new instance
can pass the ingest check with `ingest: publication not configured yet`. Read
the message. Once both repositories are on `main` and match their local
`origin/main` references, it says `ingest: ready to publish`. That check cannot
confirm push access. A real import fetches both origins and checks equality
again before it starts.

You can inspect status, audit pages, collect articles and preview an import
without publication remotes. A preview with `ingest --dry-run` shows routing
decisions without fetching, writing, starting a draft or taking the ingest lock.
Browser inbox collection has its own Git requirements.

## Review a draft

Start with `status` to see each clip's state and the evidence for it. To limit
`ingest` to one clip, pass `--clip` with the full ID or a unique prefix of at
least eight characters. Without a filter it considers the queue.

1. Clips checks the clip's state, classification and sensitivity. For an
   eligible clip, the writer prepares Markdown in a separate Git worktree. Use
   `--manual` to write interactively.
2. The validator checks the page directories, protected pages, sources and
   links. A new page needs a link from another page. An index entry alone does
   not count. Clips links claim markers to the Sources section and runs brain's
   index generator before review.
3. You can inspect the full diff and the sources behind new markers. With
   `--auto-review`, a second model can accept it. If that model rejects a draft,
   Clips sends the reason back to the writer for one correction and reviews the
   result. It records a rejection if the draft still fails. A human rejection
   stands.
4. Clips publishes approved changes by fast-forward, records the writer and
   affected pages in the wiki's import ledger and updates the archive. A
   rejected draft can still produce a Git push with the rejection reason.
5. The optional `--grade` step checks new pages after publication. Read the
   grade report even if the import succeeds. A finding does not undo a push. If
   a grading run fails, the grade stays owed and the next `--grade` run retries
   it.

## Check or recover work

| Command             | When to use it                                                                                                                                                                                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audit`             | Check saved evidence for changes, missing pages, unresolved citations and marked quotes absent from their sources. Exit 2 means there are findings. Unmarked quotes do not get this check.                                                                                        |
| `grade`             | Supply one or more `--page` paths relative to the wiki page root. A model checks claims against saved clips and local sources. Unsupported claims, wrong attributions and pages it could not grade give exit 2. Read the separate counts for uncheckable claims and exempt pages. |
| `reconcile --cited` | Record pending clips whose URLs the wiki already cites and move them to processed without drafting. This pushes changes. Preview with `--dry-run` first.                                                                                                                          |
| `requeue`           | Use `--clip` to retry an eligible transport failure. This moves the clip back to pending and pushes the archive. A sensitivity decision is not a retryable failure.                                                                                                               |

## Model settings

Set the fields below in `runners` in your data configuration. Environment
variables override the same fields for the process. The selectors support
different sets of values.

| Field           | Override                 | Model choices                                                   | When unset                                   |
| --------------- | ------------------------ | --------------------------------------------------------------- | -------------------------------------------- |
| `synthesis`     | `CLIPS_SYNTHESIS_RUNNER` | `codex`, `agy-fine`, `agy-bulk`, `cursor`, `worker`, `fallback` | Announces interactive writing                |
| `grade`         | `CLIPS_GRADE_RUNNER`     | `codex`, `agy-fine`, `agy-bulk`, `cursor`, `worker`, `fallback` | Stops with setup instructions when requested |
| `triage`        | `CLIPS_TRIAGE_RUNNER`    | `codex`, `agy-bulk`, `worker`, `fallback`                       | Stops before classification                  |
| `triageRefiner` | `CLIPS_TRIAGE_REFINER`   | `codex`, `agy-fine`, `agy-bulk`, `worker`, `fallback`           | Skips the second pass on uncertain titles    |

An unset stage starts no model of its own. Before 2026-09-17, selectors read
environment variables directly and an empty configuration could start agy.
Automatic review is separate. It uses agy by default when requested, or the
worker if `CLIPS_REVIEW_RUNNER` is `worker`.

On quota exhaustion, `fallback` switches from agy fine to agy bulk for writing,
from Codex to agy bulk for triage and from Codex to agy fine for refinement.
Grading skips Codex if it may have written the page. When Codex is ruled out or
out of credit, Clips looks for an eligible grader in order of preference,
starting with Cursor, then agy fine and agy bulk. The engine sets CLI model
names in [src/models](../src/models/). The executable check in `doctor` looks on
PATH. It cannot verify authentication, credit or an independent grader.

The worker can run the model you pin on your own machine. It uses queues
`clips.synthesis`, `clips.grade`, `clips.triage` and `clips.refine`. Configure
its address, producer token and model under `worker/` in the data directory. The
overrides are `CLIPS_WORKER_URL`, `CLIPS_WORKER_TOKEN_FILE` and
`CLIPS_WORKER_MODEL`. Keep the token in a file.

For a new draft the worker normally runs two jobs without tools. One selects
pages and one returns text. Clips writes full new pages and merges changes to
existing pages in the worktree. See the
[worker contract](worker-synthesis-contract.md) for queue access and response
fields.

Worker grading sends a job per page without tools. Evidence goes in the prompt,
up to 512 KiB. The whole job must fit `max_payload_bytes`. The worker chooses
the executor. When Clips knows the writer it checks the executor that answered
and discards a verdict that fails the independence check. Read
[model access and review](boundary-decision.md) before enabling any runner.

## JSON reports

Both `status --json` and `doctor --json` print one document with
`schemaVersion: 1`. The basic reports omit clip IDs, titles, URLs, paths and
free text. With no skips they use the same exit codes as the human reports.

- Status includes counts by state, oldest capture time for each state except
  `reconciled`, and daily intake over 30 UTC days. Inconsistent clips give
  exit 2. Unreadable clips alone do not.
- Doctor returns `name`, `ok` and a fixed `code` for each check. After `--json`
  you can repeat `--skip NAME` with known check names. For example, a monitor
  without credentials can use `--skip credentials`. The check still runs. Its
  reported result becomes `ok: true` with code `skipped`, which can change the
  exit status.
- Adding `--items` to JSON status includes every waiting clip and the 50 most
  recently updated reconciled clips from the same pass. Each item has a
  16-character hexadecimal digest in place of its clip ID, state, reason code,
  pipeline stage, capture and transition times, attempts and `lastRun`. Failures
  include stage and code without the message. Treat this report as private
  because `pages` can reveal wiki paths from the ledger.

Clips keeps the 20 most recent synthesis runs per clip under `clips-runs/` in
the wiki's Git directory, outside the working tree. Records include start time,
duration, outcome, model, execution settings, worker job IDs and token counts
when Codex (via its JSON event stream) or agy reports them.

## Development

Clone [brain](https://github.com/syntopica/brain) and clips as siblings, for
example `engines/brain` and `engines/clips`. Use uv to sync brain's Python
environment. Install all pnpm dependencies in clips, including development
packages. Sync the clips Python environment with uv for the adapters under
`tools/`.

The `test` script runs Vitest with coverage. The `check` script includes type
checking, lint, formatting, tests and dependency checks. Pytest covers the
Python adapters. See the [quality workflow](../.github/workflows/quality.yml)
for the exact commands and Python versions.

Integration tests copy brain's real index generator into synthetic repositories.
Without the sibling checkout those suites skip and coverage can fall below the
required 76% of lines. A clips-only run on 2026-10-11 measured 74.96%. CI uses
the brain commit in [`.brain-engine-ref`](../.brain-engine-ref).
