"""How the purge counts its limit, and what a network error does to it."""

from pathlib import Path

from tests.chatgpt_page_run import chatgpt_page_run

NOON = "2026-08-20T12:00:00Z"


def _purge(names, listed, **options):
    report = chatgpt_page_run(
        Path("purge/build-purge-script.js"),
        "buildPurgeScript",
        {"__cgPurgeQueue": [{"id": name, "updated": 1787227200} for name in names], **options},
        [{"id": name, "update_time": NOON} for name in listed],
    )
    prefix = "PATCH /backend-api/conversation/"
    asked = [item.removeprefix(prefix) for item in report["requests"] if item.startswith(prefix)]
    return report, asked


def test_the_limit_counts_what_can_be_deleted_across_the_chunks() -> None:
    names = ["purged-1", "purged-2", "a", "b", "c", "d"]
    report, asked = _purge(names, ["a", "b", "c", "d"], __cgPurgeLimit=2, __cgPurgeRelist=3)

    assert asked == ["a", "b"]
    assert report["purge"] == (
        "DONE 2 deleted, 0 already gone, 0 failed, 2 withheld, stopped at the limit of 2"
    )


def test_a_limit_met_at_the_end_of_a_chunk_does_not_list_the_account_again() -> None:
    report, asked = _purge(["a", "b"], ["a", "b"], __cgPurgeLimit=1, __cgPurgeRelist=1)

    assert asked == ["a"]
    assert len([item for item in report["requests"] if "is_archived=false" in item]) == 1


def test_a_network_error_is_tried_again() -> None:
    dropped = {"/backend-api/conversation/a": 2}
    report, asked = _purge(["a", "b"], ["a", "b"], dropped=dropped, __cgPurgeWorkers=1)

    assert asked == ["a", "a", "a", "b"]
    assert report["purge"] == "DONE 2 deleted, 0 already gone, 0 failed, 0 withheld"


def test_a_conversation_the_network_never_lets_through_is_a_failure_of_its_own() -> None:
    dropped = {"/backend-api/conversation/a": 99}
    report, _ = _purge(["a", "b"], ["a", "b"], dropped=dropped)

    assert report["failed"] == [{"id": "a", "outcome": "retries exhausted on Failed to fetch"}]
    assert report["purge"] == "DONE 1 deleted, 0 already gone, 1 failed, 0 withheld"
