"""The redirect rules both page transports follow."""

import urllib.error
import urllib.request
from http.client import HTTPMessage
from typing import IO, TYPE_CHECKING

if TYPE_CHECKING:
    from tools.clips.src.capture.is_medium_url import is_medium_url
else:
    from is_medium_url import is_medium_url

MAX_REDIRECTS = 5


class HttpsOnlyRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Re-check the scheme and the cookie at every hop.

    Checking only the URL the caller passed says nothing about where it ends up,
    and a redirect to `http://` would silently downgrade the fetch. The base
    class also copies every header to the new host, and the only cookies these
    transports carry are the owner's Medium session, so a hop that leaves Medium
    drops them.
    """

    max_redirections = MAX_REDIRECTS

    # The six parameters are urllib.request.HTTPRedirectHandler's, not ours:
    # PLR0913/PLR0917 cannot be cleared here without breaking the override.
    def redirect_request(
        self,
        req: urllib.request.Request,
        fp: IO[bytes],
        code: int,
        msg: str,
        headers: HTTPMessage,
        newurl: str,
    ) -> urllib.request.Request | None:
        """Refuse the hop when it leaves https, and drop the cookie when it leaves Medium."""
        if not newurl.lower().startswith("https://"):
            raise ValueError(f"refusing a non-https redirect to {newurl}")
        redirected = super().redirect_request(req, fp, code, msg, headers, newurl)
        if redirected is not None and not is_medium_url(newurl):
            redirected.remove_header("Cookie")
        return redirected
