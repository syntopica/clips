"""Run agy: extracted from screen_pending.py."""

import subprocess
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.capture.model_call_error import ModelCallError
    from tools.capture.unwrap import unwrap
else:
    from model_call_error import ModelCallError
    from unwrap import unwrap

BULK_MODEL = "gemini-4-hydrogen-medium"

PRINT_TIMEOUT = "20m"

CALL_TIMEOUT_SECONDS = 25 * 60


def capture_screen_pending_run_agy(prompt: str, schema_path: Path) -> dict[str, Any] | None:
    """The bulk model on one batch, read-only. None on an answer that cannot be read."""
    try:
        completed = subprocess.run(
            [
                "agy",
                "-p",
                prompt,
                "--model",
                BULK_MODEL,
                "--json-schema",
                str(schema_path),
                "--output-format",
                "json",
                "--print-timeout",
                PRINT_TIMEOUT,
                "--sandbox",
                "--mode",
                "plan",
            ],
            capture_output=True,
            text=True,
            timeout=CALL_TIMEOUT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired as error:
        raise ModelCallError(f"no answer in {CALL_TIMEOUT_SECONDS} seconds") from error
    except OSError as error:
        raise ModelCallError(f"could not be started: {error.strerror}") from error
    if completed.returncode != 0:
        # agy prints a spent quota on stdout.
        printed = " ".join(f"{completed.stderr} {completed.stdout}".split())
        raise ModelCallError(f"exit {completed.returncode}: {printed[-400:]}")
    return unwrap(completed.stdout)
