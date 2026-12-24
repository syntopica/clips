"""The Python tools and the engine must give one page one address, and two pages two."""

import json
from pathlib import Path

import pytest

from tests.capture_modules import load_capture_module

# Read by src/harvest/newsletter/normalize-article-url.test.ts as well.
ADDRESSES = json.loads((Path(__file__).parent / "data" / "article-addresses.json").read_text())


@pytest.mark.parametrize(("address", "normalized"), ADDRESSES)
def test_both_forms_agree_with_the_engine(address: str, normalized: str) -> None:
    stored = load_capture_module("normalized_url").normalized_url(address)
    indexed = load_capture_module("url_index").normalize(address)

    assert stored == normalized
    base, mark, query = normalized.partition("?")
    assert indexed == base.lower() + mark + query
