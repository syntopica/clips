"""The scripts that run in the logged-in page, against a stand-in account.

The purge cannot be undone, so what these hold is what it must never touch: a
conversation continued after its export.
"""

import json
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


def test_a_payload_survives_being_cut_into_slices_anywhere() -> None:
    title = "\u0436 \U0001f600"
    report = _collect({"__cgQueue": None}, [{"id": "a", "update_time": NOON, "title": title}])

    [index, _] = report["payloads"]
    # Half of a pair of UTF-16 units does not come out of the page as it was.
    assert index.isascii()
    assert json.loads(index)["summaries"][0]["title"] == title


def test_a_queue_listed_for_another_account_is_not_fetched() -> None:
    listed = _collect({"__cgQueue": None}, [{"id": "a", "update_time": NOON}])
    account = json.loads(listed["payloads"][0])["account"]
    queue = {"__cgQueue": [{"id": "a"}]}

    other = _collect({**queue, "__cgAccount": account + "2"}, [])
    assert _fetched(other) == []
    assert other["vault"] == []
    assert other["collector"].startswith("ERROR: the queue was listed for another account")
    # An index made before the account was recorded has none.
    for same in (account, None):
        assert _fetched(_collect({**queue, "__cgAccount": same}, [])) == ["a"]
