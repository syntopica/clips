"""A redirect is another address chosen by somebody else, so it is checked too."""

import urllib.request
from http.client import HTTPMessage
from typing import IO, TYPE_CHECKING

if TYPE_CHECKING:
    from tools.capture.public_web_address import public_web_address
else:
    from public_web_address import public_web_address


class PublicRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Follow a redirect only to an address `public_web_address` accepts."""

    def redirect_request(
        self,
        req: urllib.request.Request,
        fp: IO[bytes],
        code: int,
        msg: str,
        headers: HTTPMessage,
        newurl: str,
    ) -> urllib.request.Request | None:
        """Refuse the hop, or leave it to the base class."""
        return super().redirect_request(req, fp, code, msg, headers, public_web_address(newurl))
