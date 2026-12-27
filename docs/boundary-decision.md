# Model access and review

Treat every captured article as untrusted text. A page can include instructions
that try to make a model open other files or send their contents elsewhere. The
prompts tell models to treat clips as evidence. A prompt cannot enforce file or
network permissions.

## Before you choose a writer

Interactive writing starts no model on its own. You can select it with
`--manual` or leave `runners.synthesis` unset. You still get the validator and
the review step. Automatic review and grading are separate options and can make
model calls even when you write the page yourself.

A command-line writer starts in a Git worktree, a separate checkout for the
draft. A process with wider permissions can read or change files outside that
directory. It can also send data to a provider. Isolate the process from files
and credentials it should never see. Choose a provider whose handling of your
data you accept.

The [worker](worker-synthesis-contract.md) takes a different approach. The model
receives text and returns proposed edits without tools. Clips checks the paths
and writes the files itself. Check where the queue can send jobs before sharing
any content. A local writer does not imply a local reviewer.

## What the validator protects

Clips limits the proposed page changes it accepts for publication. It rejects
changes outside the configured page directories, direct edits to the index,
changes to pages already marked `reviewed: true` and loss of entries from the
Contested section. A new page needs a link from another page. Clips rebuilds the
index from page summaries before review.

You decide whether to accept the diff by default. With `--auto-review`, Clips
can send the diff to a second model and publish an approved draft without a
person reading it. A diff that drops an index entry or heading, touches a
sensitive directory or includes a sensitive index entry needs human attention.
Automatic approval also depends on the reviewer's independence from the writer.

These checks apply to the proposed changes. They cannot undo anything a writer
already did elsewhere on your computer.

## What leaves the machine

Triage can send titles, words from URLs and the topics and profile you supplied.
Screening can send article text. Writing can expose the clip, the wiki index and
existing pages. Review can expose a diff and source references. Grading compares
page claims with saved evidence.

Clips routes clips marked private or restricted away from automatic writing.
Grading refuses pages and local sources in `business/`, `personal/` and
`people/`, and evidence from clips marked private or restricted. These checks
depend on file locations and metadata. Keep private text out of material you
send to a model.

For read-only work, runners use measures such as plan mode, a read-only sandbox
or a prompt with no tools. The Codex grader opens files in read-only mode. The
protections depend on the runner. In particular, agy normally receives evidence
inline in plan mode. Above 512 KiB of evidence, within the grading budget,
[agy gets paths](../src/grade/agy-args-for-page.ts) and
[permission to open files](../src/grade/agy-file-grade-args.ts). A malicious
clip could then expose other readable files. The grading command reports
findings without editing the wiki.

## Who can grade a page

With `--grade`, Clips uses the writer recorded by the run, including a fallback,
and checks new pages after publication. A separate grade uses authors from the
wiki's import records. The guard blocks the model groups that wrote the page
even when you pin a grader. An unrecognized recorded model rules out every
group.

If there is no record, a pinned grader can run with a warning. The fallback uses
the configured writer as a guide. Interactive writing records no specific model
to exclude. In these cases you must keep the writer and grader separate
yourself.

## The Codex decision

The shipped [decision file](../boundary-decision.json) sets `CODEX_DISABLED` for
synthesis. The [writer selector](../src/cli/select-synthesizer.ts) falls back to
interactive writing. This setting governs the Codex writer only.

To record a separate decision for an instance, keep the file in the data
directory and name it in `clips.boundaryDecision`. A null setting uses the
shipped file. Document the mechanisms you tested, the results and any risk you
accept. The [decision reader](../src/sandbox/read-boundary-decision.ts) checks
the required probe results for `CODEX_ENABLED`. It accepts
`CODEX_OPERATOR_OVERRIDE` without passing probes.

An accepted decision does not install a sandbox. The
[Codex invocation](../src/codex/codex-exec-arguments.ts) requests
`danger-full-access` and search. It allows reads, writes and network access. The
[historical sandbox experiments](sandbox-boundary.md) explain why isolating a
plain command did not prove the same boundary for Codex. Use this page for the
shipped behavior.
