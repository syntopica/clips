"""Where a reading batch's list of articles lives."""

from pathlib import Path


def batch_articles_path(directory: Path, bucket: str, index: int) -> Path:
    """The list `read_batch.py` leaves beside batch `index`, for `record_reading.py`.

    One name in one place: the two scripts run days apart, and a verdict is only
    recorded for an address on this list.
    """
    return directory / f"{bucket}-b{index}-articles.json"
