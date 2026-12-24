"""The model command itself failed, so asking it about the next batch is no use."""


class ModelCallError(Exception):
    """Carries what the command printed: a spent quota, an unknown model, a timeout."""
