"""The scripts that run in the logged-in page, against a stand-in account.

The purge cannot be undone, so what these hold is what it must never touch: a
conversation continued after its export.
"""

from pathlib import Path

from tests.chatgpt_page_run import chatgpt_page_run

NOON = "2026-08-20T12:00:00.123456Z"
NOON_SECONDS = 1787227200.123456
LATER = "2026-08-21T09:00:00+00:00"


def _purge(queue, *lists, **options):
    return chatgpt_page_run(
        Path("purge/build-purge-script.js"),
        "buildPurgeScript",
        {"__cgPurgeQueue": queue, **options},
        *lists,
    )


def _collect(window, listed):
    return chatgpt_page_run(
        Path("collect/build-collect-script.js"), "buildCollectionScript", window, listed
    )


def _fetched(report) -> list[str]:
    prefix = "GET /backend-api/conversation/"
    return [item.removeprefix(prefix) for item in report["requests"] if item.startswith(prefix)]


def test_the_purge_leaves_a_conversation_continued_after_its_export() -> None:
    queue = [{"id": name, "updated": NOON_SECONDS} for name in ("same", "continued", "elsewhere")]
    report = _purge(
        queue,
        [
            {"id": "same", "update_time": NOON},
            {"id": "continued", "update_time": LATER},
            {"id": "never-exported", "update_time": NOON},
        ],
    )

    deleted = [item for item in report["requests"] if item.startswith("PATCH")]
    assert deleted == ["PATCH /backend-api/conversation/same"]
    assert report["withheld"] == [
        {"id": "continued", "reason": "changed since the export"},
        {"id": "elsewhere", "reason": "not listed"},
    ]
    assert report["purge"] == "DONE 1 deleted, 0 already gone, 0 failed, 2 withheld"
    # `purge.sh` refuses to start while this line says "listing".
    assert not report["collector"].startswith("listing")


def test_a_long_purge_lists_the_account_again_before_going_on() -> None:
    queue = [{"id": name, "updated": NOON_SECONDS} for name in ("first", "second")]
    report = _purge(
        queue,
        [{"id": "first", "update_time": NOON}, {"id": "second", "update_time": NOON}],
        [{"id": "second", "update_time": LATER}],
        __cgPurgeRelist=1,
    )

    deleted = [item for item in report["requests"] if item.startswith("PATCH")]
    assert deleted == ["PATCH /backend-api/conversation/first"]
    assert report["withheld"] == [{"id": "second", "reason": "changed since the export"}]


def test_a_failed_listing_deletes_nothing_and_frees_the_tab() -> None:
    report = _purge([{"id": "a", "updated": NOON_SECONDS}], None)

    assert not [item for item in report["requests"] if item.startswith("PATCH")]
    assert report["purge"].startswith("ERROR")
    assert not report["collector"].startswith("listing")


def test_the_purge_leaves_a_conversation_whose_age_the_account_does_not_give() -> None:
    report = _purge([{"id": "a", "updated": NOON_SECONDS}], [{"id": "a"}])

    assert not [item for item in report["requests"] if item.startswith("PATCH")]
    assert report["withheld"] == [{"id": "a", "reason": "no update time"}]


def test_a_listing_run_fetches_only_what_is_new_or_changed() -> None:
    report = _collect(
        {
            "__cgQueue": None,
            "__cgExported": [
                ["same", NOON_SECONDS],
                ["continued", NOON_SECONDS],
                ["undated", None],
            ],
        },
        [
            {"id": "same", "update_time": NOON},
            {"id": "continued", "update_time": LATER},
            {"id": "undated", "update_time": NOON},
            {"id": "new", "update_time": LATER},
        ],
    )

    assert _fetched(report) == ["continued", "undated", "new"]
    assert report["vault"][0] == "chatgpt-index.json"


def test_an_empty_queue_does_not_start_a_full_fetch() -> None:
    report = _collect({"__cgQueue": []}, [{"id": "a", "update_time": NOON}])

    assert report["requests"] == ["GET /api/auth/session"]
    assert report["collector"].startswith("DONE 0 fetched")
