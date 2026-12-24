"""Where this instance keeps its newsletter triage runs."""

import subprocess
import sys
from pathlib import Path

CLI = Path(__file__).resolve().parents[2] / "src/harvest/triage/print-triage-root-cli.ts"


def default_triage_directory() -> Path:
    """Ask the engine, which writes the runs, and stop when there are none.

    A path under one person's home stood here: elsewhere the directory was
    simply not there, and the commands reported that nothing needed doing.
    """
    answer = subprocess.run(["node", str(CLI)], capture_output=True, text=True, check=False)
    if answer.returncode != 0:
        sys.exit(f"the triage directory is not configured: {answer.stderr.strip()}")
    directory = Path(answer.stdout.strip())
    if not directory.is_dir():
        sys.exit(f"{directory} does not exist, so there are no triage runs to read")
    return directory
