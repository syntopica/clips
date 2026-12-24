"""Where the Python configuration reader lives for a test that needs it.

The reader ships in the brain engine, so in the monorepo and in the brain
repository it is this checkout, while the clips repository reaches it through a
sibling checkout the way a real instance does. A linked worktree elsewhere has no
such sibling, so the pre-push hook names the main checkout's in BRAIN_ENGINE_ROOT,
as for the JavaScript suites. When there is none of these there is no reader, and
the tests that need one skip rather than lie.
"""

import os
from pathlib import Path

READER = "tools/index/current_syntopica_config.py"
SIBLINGS = ("brain", "syntopica-brain", "engine-brain")


def brain_engine_path(root: Path) -> Path | None:
    """Return the checkout that provides the reader, or None when there is none."""
    named = os.environ.get("BRAIN_ENGINE_ROOT")
    # Whole, because a fixture links to it from another directory.
    candidates = [
        *([Path(named).resolve()] if named else []),
        root,
        *(root.parent / name for name in SIBLINGS),
    ]
    return next((path for path in candidates if (path / READER).is_file()), None)
