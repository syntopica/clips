"""The answer schema as a temporary file, for a CLI that takes a path."""

import json
import tempfile
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any


@contextmanager
def written_schema(schema: dict[str, Any], prefix: str) -> Iterator[str]:
    """The path of a file holding the schema, removed however the block ends."""
    with tempfile.TemporaryDirectory(prefix=prefix) as directory:
        path = Path(directory) / "schema.json"
        path.write_text(json.dumps(schema), encoding="utf-8")
        yield str(path)
