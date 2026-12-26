"""List the tracked files that name something private to the owner's instance."""

import re
from pathlib import Path

# The harvest reads mail through this CLI, so its own source has to name it. The
# product stays on the private list because its unpublished plans match on
# nothing else: only this term is excused, and only where the integration lives.
# Notes and documentation are still scanned for it.
MAIL_CLI = "vexa"
MAIL_CLI_PATHS = (
    "knip.config.ts",
    "src/audit/",
    "src/capture/",
    "src/grade/",
    "src/harvest/",
    "tests/personal_identifier_matches.py",
    "tools/daily/launchd/",
)


def personal_identifier_matches(root: Path, files: list[str], patterns: Path) -> list[str]:
    # An empty expression would match every file.
    listed = [line for line in patterns.read_text(encoding="utf-8").splitlines() if line.strip()]
    excused = [line for line in listed if line.strip().lower() != MAIL_CLI]
    # Compiled here rather than handed to ripgrep, which CI runners do not have.
    everywhere, integration = (
        [re.compile(line, re.IGNORECASE | re.MULTILINE) for line in lines]
        for lines in (listed, excused)
    )
    matches: list[str] = []
    for name in files:
        text = (root / name).read_text(encoding="utf-8", errors="replace")
        expressions = integration if name.startswith(MAIL_CLI_PATHS) else everywhere
        if any(expression.search(text) for expression in expressions):
            matches.append(name)
    return sorted(matches)
