"""Merge repeated mentions of one place.

Two mentions are the same place only when the names match AND they are close
together, so two branches of a chain stay apart. Adapted from astrail-webmcp (MIT).
"""

import re
import unicodedata

from .geo import distance_m

SAME_PLACE_M = 500


def name_key(name):
    plain = unicodedata.normalize("NFKD", name or "")
    plain = "".join(ch for ch in plain if not unicodedata.combining(ch))
    return re.sub(r"[\W_]+", " ", plain.lower()).strip()


def same_place(a, b):
    names = {name_key(a["name"]), name_key(a.get("name_local"))} - {""}
    others = {name_key(b["name"]), name_key(b.get("name_local"))} - {""}
    if not names & others:
        return False
    if None in (a.get("lat"), b.get("lat")):
        return a.get("lat") is b.get("lat")
    return distance_m((a["lat"], a["lng"]), (b["lat"], b["lng"])) < SAME_PLACE_M


def merge(places):
    """Keep the first mention of each place, preferring one we are sure about."""
    kept = []
    for place in places:
        for i, other in enumerate(kept):
            if same_place(place, other):
                if place.get("sure") and not other.get("sure"):
                    kept[i] = place
                break
        else:
            kept.append(place)
    return kept
