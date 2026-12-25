"""The interactive BOM page, served into a sandboxed frame.

The page comes from the project's repository, so it runs in an origin of its own
(see ``repository_file_headers``). InteractiveHtmlBom keeps its settings and the
sourced and placed marks in ``localStorage``, which such an origin does not have.
The script below stands in for it: it starts from the entries the Prism tab puts
in the frame's name and posts each change back to the tab, which keeps them
(``frontend/src/components/assembly-assistant-frame.tsx``).
"""

from __future__ import annotations

import gzip
import re
from collections.abc import Callable

from fastapi import Request, Response

from app.api._helpers import accepts_gzip, etag_matches, repository_file_headers
from app.services import file_service

_STORAGE_SCRIPT = b"""<script>
(function () {
  // A copy saved from here and opened on its own has the real one.
  try { if (window.localStorage) return; } catch (e) {}
  var entries = new Map();
  try { entries = new Map(Object.entries(JSON.parse(window.name))); } catch (e) {}
  function changed(key, value) {
    // The name outlives the page's own reload, after "Clear settings".
    window.name = JSON.stringify(Object.fromEntries(entries));
    window.parent.postMessage({ type: "prism-ibom-storage", key: key, value: value }, "*");
  }
  Object.defineProperty(window, "localStorage", { value: {
    get length() { return entries.size; },
    key: function (index) { return Array.from(entries.keys())[index] ?? null; },
    getItem: function (key) { return entries.get(String(key)) ?? null; },
    setItem: function (key, value) { entries.set(String(key), String(value)); changed(String(key), String(value)); },
    removeItem: function (key) { entries.delete(String(key)); changed(String(key), null); },
  } });
})();
</script>"""

_HEAD = re.compile(rb"<head(\s[^>]*)?>", re.IGNORECASE)

#: Part of the ETag. Raise it when the script changes.
_PAGE_VERSION = 2


def ibom_page_response(
    request: Request, read: Callable[[], bytes], content_key: str, headers: dict[str, str]
) -> Response:
    """Serve the page ``read`` returns. Call it from a worker thread: it compresses here."""
    etag = f'"{content_key}-ibom{_PAGE_VERSION}"'
    response_headers = {**headers, **repository_file_headers("ibom.html"), "ETag": etag, "Vary": "Accept-Encoding"}
    if etag_matches(request, etag):
        return Response(status_code=304, headers=response_headers)
    page = _HEAD.sub(lambda head: head[0] + _STORAGE_SCRIPT, read(), count=1)
    if accepts_gzip(request):
        page = gzip.compress(page, compresslevel=file_service.GZIP_COPY_LEVEL, mtime=0)
        response_headers["Content-Encoding"] = "gzip"
    return Response(page, media_type="text/html", headers=response_headers)
