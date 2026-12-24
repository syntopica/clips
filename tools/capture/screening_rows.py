"""The rows of a classification run for one screened batch."""

import hashlib
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.capture.url_index import normalize
else:
    from url_index import normalize


def screening_rows(
    batch: list[dict[str, Any]], answer: dict[str, Any] | None, prompt: str, run: dict[str, str]
) -> list[dict[str, Any]]:
    """One row per clip the model gave a verdict for; `run` is what every row repeats."""
    verdicts = {v["id"]: v for v in (answer or {}).get("verdicts", [])}
    prompt_sha256 = hashlib.sha256(prompt.encode()).hexdigest()
    return [
        {
            "capture_id": clip["id"],
            "normalized_url": normalize(clip["url"]),
            "title": clip["title"],
            "bucket": verdicts[clip["id"]]["bucket"],
            "topic": "screen",
            "reason": verdicts[clip["id"]].get("reason", ""),
            "model": run["model"],
            "prompt_sha256": prompt_sha256,
            "classified_at": run["date"],
        }
        for clip in batch
        if clip["id"] in verdicts
    ]
