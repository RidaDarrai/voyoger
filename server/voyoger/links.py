"""Recognise video links and reduce them to one canonical form.

The host allowlist also keeps the importer from fetching arbitrary addresses.
Instagram matching adapted from astrail-webmcp (MIT), see THIRD_PARTY.md.
"""

import re
from urllib.parse import urlsplit

URL = re.compile(r"https?://[^\s<>\"']+")
INSTAGRAM = re.compile(r"^/(?:[\w.]+/)?(reels?|p|tv)/([\w-]+)/?$")
TIKTOK = re.compile(r"^/@[\w.-]+/(?:video|photo)/(\d+)/?$")


def _parts(url):
    try:
        parts = urlsplit(url.strip())
        _ = parts.port  # raises on a malformed port
    except ValueError:
        return None
    if parts.scheme not in ("http", "https") or parts.username:
        return None
    return parts


def canonical(url):
    """The canonical video link, or None when the site is not supported."""
    parts = _parts(url)
    if not parts:
        return None
    host = (parts.hostname or "").removeprefix("www.")
    if host == "instagram.com" and (m := INSTAGRAM.match(parts.path)):
        kind = "reel" if m[1].startswith("reel") else "p"
        return f"https://www.instagram.com/{kind}/{m[2]}"
    if host in ("tiktok.com", "m.tiktok.com") and TIKTOK.match(parts.path):
        return f"https://www.tiktok.com{parts.path.rstrip('/')}"
    if host in ("vm.tiktok.com", "vt.tiktok.com") and len(parts.path) > 1:
        return f"https://{host}{parts.path}"
    return None


def find(text):
    """The first supported link in shared text; apps often add words around it."""
    for match in URL.findall(text or ""):
        if link := canonical(match.rstrip(".,)!")):
            return link
    return None
