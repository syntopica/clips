"""Image addresses that only mean something next to the address of their page."""

import json

import pytest

from tests.capture_modules import load_capture_module, write_clip

PAGE = "https://example.com/posts/one?a=1"


@pytest.fixture()
def backfill(monkeypatch):
    module = load_capture_module("backfill_assets")
    monkeypatch.setattr(module, "fetch", lambda url: (url.encode(), "ok", "image/png"))
    return module


def run(backfill, tmp_path, markup, metadata):
    connection = load_capture_module("url_index").connect(tmp_path)
    clip = write_clip(tmp_path, "clips/pending/a", metadata, {"source.html": markup})
    backfill.backfill_clip(clip, connection, dry_run=False)
    assert (clip / "source.html").read_text() == markup
    local = clip / "source.local.html"
    assets = json.loads((clip / "assets.json").read_text())["assets"]
    return assets, local.read_text() if local.exists() else None


@pytest.mark.parametrize(
    ("address", "resolved"),
    [
        ("/images/a.png", "https://example.com/images/a.png"),
        ("b.png?w=1&amp;q=2", "https://example.com/posts/b.png?w=1&q=2"),
        ("//cdn.example.com/a.png", "https://cdn.example.com/a.png"),
    ],
)
def test_a_relative_image_is_fetched_from_the_site_of_its_page(
    backfill, tmp_path, address, resolved
) -> None:
    markup = f'<p class="{address}"><img src="{address}">'
    assets, local = run(backfill, tmp_path, markup, {"url": PAGE})
    assert list(assets) == [resolved]
    assert local == f'<p class="{address}"><img src="{assets[resolved]["file"]}">'


def test_every_candidate_of_a_relative_srcset_is_resolved(backfill, tmp_path) -> None:
    markup = '<img srcset="/s,1.png 320w, /b,2.png 1400w,//cdn.example.com/c.png">'
    assets, local = run(backfill, tmp_path, markup, {"url": PAGE})
    assert list(assets) == ["https://example.com/b,2.png"]
    file = assets["https://example.com/b,2.png"]["file"]
    assert local == (
        f'<img srcset="https://example.com/s,1.png 320w, {file} 1400w,'
        'https://cdn.example.com/c.png">'
    )


def test_without_a_page_address_only_a_named_host_can_be_asked(backfill, tmp_path) -> None:
    markup = '<img src="/a.png"><img src="//cdn.example.com/a.png">'
    assets, _ = run(backfill, tmp_path, markup, None)
    assert list(assets) == ["https://cdn.example.com/a.png"]


def test_an_embedded_or_broken_address_is_left_alone(backfill, tmp_path) -> None:
    markup = '<img src="data:image/gif;base64,AA"><img src="//[broken"><img src="#">'
    assert run(backfill, tmp_path, markup, {"url": PAGE}) == ({}, None)
