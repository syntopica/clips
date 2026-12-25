"""Mask the credentials a downloaded conversation carries."""

import re

# Tool calls record the short-lived upload tokens ChatGPT hands its sandbox. A
# call is JSON inside a JSON string, so its quotes come escaped to any depth.
TOKEN_FIELD = re.compile(r'(\b(?:\w+_)?token\\*"\s*:\s*\\*")[^"\\\s]{20,}', re.IGNORECASE)
BEARER = re.compile(r"(\bBearer )[A-Za-z0-9._~+/=-]{20,}")


def redact_tokens(text: str) -> str:
    """The same JSON text with every token value replaced."""
    return BEARER.sub(r"\1[REDACTED_SECRET]", TOKEN_FIELD.sub(r"\1[REDACTED_SECRET]", text))
