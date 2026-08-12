"""Freely licensed photos from Wikimedia Commons, always with their credit.

Wikimedia only serves apps that name themselves and give a contact address, so this
stays off until USER_AGENT is set, for example "my-trips/1.0 (me@example.com)".
See https://w.wiki/4wJS.
"""

import html
import os
import re

from .web import get_json

API = "https://commons.wikimedia.org/w/api.php"


def _text(meta, key):
    value = (meta.get(key) or {}).get("value", "")
    return html.unescape(re.sub(r"<[^>]+>", "", value)).strip()


def photo(query):
    """The best match as {url, author, license, page}, or None."""
    if not os.environ.get("USER_AGENT"):
        return None
    data = get_json(
        API, action="query", format="json", generator="search", gsrnamespace=6, gsrlimit=5,
        gsrsearch=f"{query} filetype:bitmap", prop="imageinfo", iiprop="url|extmetadata",
        iiurlwidth=1200, iiextmetadatafilter="Artist|LicenseShortName",
    )
    pages = ((data or {}).get("query") or {}).get("pages", {}).values()
    for page in sorted(pages, key=lambda p: p["index"]):
        info = (page.get("imageinfo") or [{}])[0]
        meta = info.get("extmetadata") or {}
        license_ = _text(meta, "LicenseShortName")
        if info.get("thumburl") and license_:
            return {
                "url": info["thumburl"],
                "author": _text(meta, "Artist")[:80] or "Unknown author",
                "license": license_,
                "page": info["descriptionurl"],
            }
    return None
