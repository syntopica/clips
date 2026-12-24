"""When a fetched conversation last changed."""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.chatgpt.epoch_seconds import epoch_seconds
else:
    from epoch_seconds import epoch_seconds


def last_update(summary: dict[str, Any], tree: dict[str, Any]) -> float | None:
    """The later of the times the list and the conversation itself give.

    The conversation is fetched after it is listed, so the copy covers both. With
    the tree's time alone, a list that runs slightly ahead of it would send the
    same conversation back to be fetched on every run.
    """
    times = [epoch_seconds(source.get("update_time")) for source in (summary, tree)]
    return max((time for time in times if time is not None), default=None)
