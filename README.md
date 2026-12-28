<p align="center"><img src="https://raw.githubusercontent.com/syntopica/clips/main/docs/images/hero.png" width="100%" alt="A white robot clips passages from articles and newsletters for wiki pages with numbered links to their sources"></p>

# clips

**Turn saved web pages and newsletters into Markdown wiki pages with citations
you can check.**

[![Quality on main](https://github.com/syntopica/clips/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/syntopica/clips/actions/workflows/quality.yml)
[![MIT license](https://img.shields.io/github/license/syntopica/clips)](https://github.com/syntopica/clips/blob/main/LICENSE)
[![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-blue.svg)](https://github.com/syntopica/clips/blob/main/pyproject.toml)

Your reading list is full of articles and newsletters you never reopen. On the
day you travel, an AI summary says the last ferry leaves at seven. You cannot
find the original timetable to check.

Clips keeps the source text. A model can draft a new wiki page or update one you
already have. A validator checks the changes. You review the draft before
publication, or you can ask a second model to do it. Later, you can check a
quote against the saved copy even if the web page has changed.

<p align="center"><img src="https://raw.githubusercontent.com/syntopica/clips/main/docs/images/how-it-works.png" width="100%" alt="Save an article, screen it for relevance, write a wiki page and verify its claims"></p>

## Install

For this example, use Bash, Git, Node.js 26 and pnpm 12.28.0. The locked
dependencies also support Node.js 22 from 22.22.2 and Node.js 24 from 24.15.0. A
full import also needs Python 3.12 or newer and uv.

Start in an empty directory. Keep these checkout names so the example
configuration can find both engines.

```bash
git clone https://github.com/syntopica/brain.git syntopica-brain
git clone https://github.com/syntopica/clips.git syntopica-clips
pnpm --dir syntopica-clips install --frozen-lockfile --prod
```

Stay in the same directory for the example. There is no build step or global
`clips` command.

## Catch a wrong quote

This example uses one saved newsletter and one wiki page. It runs locally
without a model, account or Git remote for your data.

The newsletter says six. The page says seven. The marker `[S1]` points to the
first entry in the page's `sources` list.

```bash
git init -q -b main demo
mkdir -p demo/clips demo/brain/topics demo/brain/sources
cp syntopica-clips/schema/syntopica.config.example.json demo/syntopica.config.json
echo 'The last ferry leaves at six.' > demo/brain/sources/newsletter.md
cat > demo/brain/topics/ferry.md <<EOF
---
title: Ferry timetable
type: topic
updated: $(date +%F)
sources:
  - sources/newsletter.md
---

The newsletter says "The last ferry leaves at seven." [S1]
EOF
syntopica-clips/clips.sh --data demo audit
```

The audit exits with code 2 because it found a problem. Here is the relevant
part of the report.

```text
...
ungrounded quotes - a marked quotation its own source does not contain
  topics/ferry.md: [S1] is quoted "The last ferry leaves at seven." and the source does not contain it
...
```

Change `seven` to `six` in `demo/brain/topics/ferry.md` and run the same check
again.

```console
$ syntopica-clips/clips.sh --data demo audit
...
0 findings
```

The audit leaves both files alone. It can catch a misquote, but it cannot tell
whether a paraphrase means the same thing as the original.

## What you get

- **A reading queue.** Sort newsletter links and saved articles by topic. Tick
  the ones you want to keep and save their text in your archive.
- **Citations you can follow.** When Clips prepares a draft for review, it turns
  source markers into links and shows which sources the new markers name.
- **Protection for pages you finished.** The validator rejects edits to pages
  marked `reviewed: true`, changes outside your page folders and new pages that
  no other page links to.
- **A second reading.** An optional grader compares claims with the cited
  material and reports unsupported claims and wrong attributions. Clips blocks a
  recorded model author from grading its own work.
- **A record of each clip.** See which clips are waiting, why a draft stopped
  and which wiki pages a published clip changed.

## Status and limits

Clips is an early command-line tool (0.1.0). CI runs on Linux. The newsletter
reader depends on the local database of one macOS mail client. It has no adapter
for other clients or for IMAP. The Medium reading list uses Chrome cookies and
macOS Keychain. There is no Windows CI job.

The demo checks a page you supply. To write and publish pages, set up a wiki and
a separate clip archive with writable Git remotes. A full import pushes to both.
Follow the
[setup guide](https://github.com/syntopica/clips/blob/main/docs/guide.md) before
you import your own articles. The browser clipper, phone shortcut and capture
service are separate from this checkout.

You review changes by default. Automatic review can approve a draft without you.
Optional grading runs **after publication** and covers newly created pages
during import. A pinned grader refuses a page that has no author record; use
`fallback` for it and check that the grader did not write the page.

For a list of links to read later, use browser bookmarks. For notes you want to
keep entirely off model services and Git remotes, write local Markdown files and
use the audit shown above.

## Privacy and safety

The audit reads local pages, source files, clip records and the wiki's import
history. It makes no network requests. Importing articles can contact their
sites. Capture mirroring can send URLs, clip directories and status to your
capture service.

Model providers or a configured worker can receive titles, article text, wiki
pages and diffs. Model calls can cost money. A web page can contain instructions
that trick a model into reading or sending other files. The validator checks
what Clips will publish. It cannot restrict a model's access to your computer.

The Codex writer ships disabled. If enabled, it runs with full filesystem and
network access. Read
[model access and review](https://github.com/syntopica/clips/blob/main/docs/boundary-decision.md)
before choosing a writer.

## Where it fits in Syntopica

Clips needs [brain](https://github.com/syntopica/brain) for the configuration
schema and wiki index. You can run Clips without the
[Syntopica hub](https://github.com/syntopica/syntopica), as in the demo. For
your own wiki, the hub can create the data directory and configuration for both
engines.

## Documentation

| Guide                                                                                                      | What it covers                                                |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [From a reading list to a wiki](https://github.com/syntopica/clips/blob/main/docs/guide.md)                | Capture, review, publication, commands and JSON reports       |
| [Example configuration](https://github.com/syntopica/clips/blob/main/schema/syntopica.config.example.json) | Paths, model choices and newsletter settings                  |
| [Model access and review](https://github.com/syntopica/clips/blob/main/docs/boundary-decision.md)          | What each model can read and when you need to review a change |
| [Worker contract](https://github.com/syntopica/clips/blob/main/docs/worker-synthesis-contract.md)          | Queue settings and the two steps a worker uses to draft pages |

## Contributing

[Report a bug](https://github.com/syntopica/clips/issues) with a small example
made from invented data. See the
[contribution guide](https://github.com/syntopica/.github/blob/main/CONTRIBUTING.md)
and
[local setup](https://github.com/syntopica/clips/blob/main/docs/guide.md#development).
Report security problems through the
[private advisory form](https://github.com/syntopica/clips/security/advisories/new).

## License

[MIT](https://github.com/syntopica/clips/blob/main/LICENSE)
