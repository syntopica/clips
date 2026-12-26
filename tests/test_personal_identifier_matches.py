"""The mail CLI is excused in its integration and nowhere else."""

from pathlib import Path

from tests.personal_identifier_matches import MAIL_CLI, personal_identifier_matches


def test_only_the_integration_may_name_the_mail_cli(tmp_path: Path) -> None:
    patterns = tmp_path / "patterns.txt"
    patterns.write_text(f"# private names\n{MAIL_CLI}\nsecret-client\n", encoding="utf-8")
    contents = {
        "src/harvest/reader.ts": f"run('{MAIL_CLI.upper()}')",
        "src/harvest/leak.ts": f"{MAIL_CLI} for Secret-Client",
        "src/ingest/page.ts": MAIL_CLI,
        "docs/plan.md": MAIL_CLI,
        ".tadu/open/task.json": MAIL_CLI,
        "README.md": "nothing private",
    }
    for name, text in contents.items():
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    assert personal_identifier_matches(tmp_path, list(contents), patterns) == [
        ".tadu/open/task.json",
        "docs/plan.md",
        "src/harvest/leak.ts",
        "src/ingest/page.ts",
    ]
