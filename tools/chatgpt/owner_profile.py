"""Who the instance's owner is, as the prompts are told."""

import os
from pathlib import Path

from tools.bootstrap.configured_text import configured_text


def owner_profile() -> str:
    """The configured `newsletter.triageProfile` as a sentence for a prompt.

    Empty without one: the prompt then works from the conversations alone. A
    description of one person was written into the prompt before.
    """
    data = os.environ.get("SYNTOPICA_DATA")
    profile = configured_text(Path(data), "newsletter.triageProfile") if data else None
    return f" About the owner: {profile[0].strip()}" if profile else ""
