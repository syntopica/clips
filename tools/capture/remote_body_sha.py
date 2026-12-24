"""Remote body sha: extracted from check_remote_drift.py."""

import hashlib
import json
import subprocess
import time
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.capture.medium_capture_cli import medium_capture_cli
else:
    from medium_capture_cli import medium_capture_cli


RETRY_PAUSE_SECONDS = 20


def remote_body_sha(url: str) -> str:
    """The sha256 of the article's extracted text as it stands right now.

    The same fetch and the same extractor the capture used, through the same
    TypeScript seam, so a difference in the hash is a difference in the article
    rather than a difference in how it was read.
    """
    for attempt in range(2):
        if attempt:
            time.sleep(RETRY_PAUSE_SECONDS)
        result = subprocess.run(
            ["node", str(medium_capture_cli()), url],
            capture_output=True,
            text=True,
            timeout=180,
            check=False,
        )
        if result.returncode == 0:
            body = json.loads(result.stdout)["article"]["body"]
            return hashlib.sha256(body.encode("utf-8")).hexdigest()
    raise RuntimeError((result.stderr.strip() or "fetch failed").splitlines()[-1])
