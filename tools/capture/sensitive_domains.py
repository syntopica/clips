"""The sites whose clips a person reads before any model does."""

import re
from pathlib import Path

HOST_NAME = re.compile(r"[a-z0-9-]+(?:\.[a-z0-9-]+)+")


def sensitive_domains(ledger: Path) -> list[str]:
    """`sensitive-domains.txt` beside the ledgers, as `read-sensitive-domains.ts` reads it.

    One host name per line and `#` comments. An entry that could never match is
    an error with its line, not a rule that silently does nothing.
    """
    path = ledger / "sensitive-domains.txt"
    if not path.exists():
        return []
    domains = []
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        entry = line.partition("#")[0].strip().lower()
        if entry and not HOST_NAME.fullmatch(entry):
            raise ValueError(f"{path}, line {number}: not a host name: {entry}")
        if entry:
            domains.append(entry)
    return domains
