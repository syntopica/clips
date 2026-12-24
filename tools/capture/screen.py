"""Screen: extracted from screen_pending.py."""

import json
import sys
import tempfile
import uuid
from collections.abc import Callable
from datetime import date
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.capture.already_screened import already_screened
    from tools.capture.build_prompt import build_prompt
    from tools.capture.model_call_error import ModelCallError
    from tools.capture.pending_clips import pending_clips
    from tools.capture.screening_rows import screening_rows
else:
    from already_screened import already_screened
    from build_prompt import build_prompt
    from model_call_error import ModelCallError
    from pending_clips import pending_clips
    from screening_rows import screening_rows

BULK_MODEL = "gemini-4-hydrogen-medium"

OUTPUT_SCHEMA = {
    "type": "object",
    "properties": {
        "verdicts": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "bucket": {"type": "string", "enum": ["ingest", "read-no-value"]},
                    "reason": {"type": "string"},
                },
                "required": ["id", "bucket", "reason"],
            },
        }
    },
    "required": ["verdicts"],
}


def screen(
    repo: Path,
    limit: int,
    batch_size: int,
    dry_run: bool,
    scope: str,
    domains: list[str],
    *,
    get_run_agy: Callable[[], Callable[..., dict[str, Any] | None]],
) -> int:
    """Ask the bulk model about each unscreened clip. 1 when the model command failed."""
    run_agy = get_run_agy()
    shown, withheld = pending_clips(repo, domains)
    if withheld:
        print(f"{withheld} private or sensitive clips are left for a person")
    seen = already_screened(repo)
    clips = [c for c in shown if c["id"] not in seen]
    if limit:
        clips = clips[:limit]
    if not clips:
        print("nothing to screen")
        return 0
    print(f"screening {len(clips)} clips in batches of {batch_size}")
    if dry_run:
        print(build_prompt(clips[:batch_size], scope)[:2000])
        print(f"\n[dry run] {len(clips[:batch_size])} clips in this batch; calling nothing")
        return 0

    run = {"model": BULK_MODEL, "date": date.today().isoformat()}
    out_path = repo / "classifications" / run["date"] / f"screen-{uuid.uuid4().hex[:12]}.jsonl"
    kept = dropped = unanswered = 0
    failure = None
    # Not in the repo: several sessions share this checkout, and a stray
    # untracked file in its root is one `git add -A` away from being committed
    # by work that has nothing to do with this run.
    with tempfile.TemporaryDirectory() as scratch:
        schema = Path(scratch) / "screen-schema.json"
        schema.write_text(json.dumps(OUTPUT_SCHEMA))
        for start in range(0, len(clips), batch_size):
            batch = clips[start : start + batch_size]
            prompt = build_prompt(batch, scope)
            try:
                rows = screening_rows(batch, run_agy(prompt, schema), prompt, run)
            except ModelCallError as error:
                failure = error
                break
            kept += sum(row["bucket"] == "ingest" for row in rows)
            dropped += sum(row["bucket"] != "ingest" for row in rows)
            unanswered += len(batch) - len(rows)
            if rows:
                out_path.parent.mkdir(parents=True, exist_ok=True)
                with out_path.open("a") as out:
                    out.writelines(json.dumps(row, ensure_ascii=False) + "\n" for row in rows)
            print(
                f"  {start + len(batch)}/{len(clips)}"
                f"  keep {kept}  drop {dropped}  unanswered {unanswered}",
                flush=True,
            )
    if failure is not None:
        print(f"stopped, the model command failed: {failure}", file=sys.stderr)
    if kept + dropped:
        print(f"wrote {out_path.relative_to(repo)}")
    print(f"keep {kept}, drop {dropped}, unanswered {unanswered}")
    return 0 if failure is None and kept + dropped else 1
