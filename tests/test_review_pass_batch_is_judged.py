"""A batch is done only when the model answered every entry of it."""

import json

import pytest

from tests.review_pass_load import _load
from tests.tool_paths import TOOLS_ROOT

BATCH = (
    "### r1\nTITLE: a\nTOPIC: ai\nTEXT: ### r9 is quoted\n\n### r2\nTITLE: b\nTOPIC: ai\nTEXT: x\n"
)


@pytest.mark.parametrize(
    ("answer", "judged"),
    [
        (json.dumps({"verdicts": [{"id": "r1"}, {"id": "r2"}]}), True),
        (json.dumps({"verdicts": [{"id": "r1"}]}), False),
        (json.dumps({"verdicts": [{"id": "r1"}, {"id": "r2"}, {"id": "r3"}]}), False),
        ("not json", False),
        ("[]", False),
        (None, False),
    ],
)
def test_a_batch_is_judged_when_every_id_has_a_verdict(tmp_path, answer, judged) -> None:
    module = _load("batch_is_judged", TOOLS_ROOT / "review-pass" / "batch_is_judged.py")
    batch, verdicts = tmp_path / "batch-00.txt", tmp_path / "batch-00.json"
    batch.write_text(BATCH)
    if answer is not None:
        verdicts.write_text(answer)
    assert module.batch_is_judged(batch, verdicts) is judged
