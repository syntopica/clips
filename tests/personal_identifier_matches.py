"""List the tracked files that name something private to the owner's instance."""

import subprocess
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
    listed = patterns.read_text(encoding="utf-8").splitlines()
    excused = [line for line in listed if line.strip().lower() != MAIL_CLI]
    integration = [name for name in files if name.startswith(MAIL_CLI_PATHS)]
    others = [name for name in files if not name.startswith(MAIL_CLI_PATHS)]
    matches: list[str] = []
    for expressions, names in ((listed, others), (excused, integration)):
        # Without a file argument ripgrep would search the whole directory, and
        # an empty expression matches every line.
        lines = [line for line in expressions if line.strip()]
        if not names or not lines:
            continue
        result = subprocess.run(
            ["rg", "-a", "-l", "-i", "-f", "-", "--", *names],
            cwd=root,
            input="\n".join(lines) + "\n",
            capture_output=True,
            text=True,
            check=False,
        )
        assert result.returncode in (0, 1), result.stderr
        matches += result.stdout.splitlines()
    return sorted(matches)
