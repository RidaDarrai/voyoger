"""Find places by name with OpenStreetMap's Nominatim."""

import threading
import time

from .web import get_json

SEARCH = "https://nominatim.openstreetmap.org/search"
AREA_KEYS = ("neighbourhood", "quarter", "suburb", "city_district", "village")
CITY_KEYS = ("city", "town", "village", "municipality", "county")

_lock = threading.Lock()
_last = 0.0


def _search(query, limit, **params):
    """Nominatim allows one request a second."""
    global _last
    with _lock:
        time.sleep(max(0, _last + 1 - time.monotonic()))
        try:
            return get_json(
                SEARCH, q=query, format="jsonv2", limit=limit, addressdetails=1, extratags=1,
                **{"accept-language": "en"}, **params,
            ) or []
        finally:
            _last = time.monotonic()


def _first(address, keys):
    return next((address[k] for k in keys if address.get(k)), None)


def _result(row):
    address = row.get("address") or {}
    tags = row.get("extratags") or {}
    street = " ".join(filter(None, (address.get("road"), address.get("house_number"))))
    return {
        "name": row.get("name") or row["display_name"].split(",")[0],
        "lat": float(row["lat"]),
        "lng": float(row["lon"]),
        "area": _first(address, AREA_KEYS),
        "city": _first(address, CITY_KEYS),
        "country": address.get("country"),
        "address": street or None,
        "type": row.get("type"),
        "hours": tags.get("opening_hours"),
    }


def destinations(query, limit=6):
    """Cities, regions and countries for the trip search box."""
    rows = _search(query, limit * 2, featureType="settlement") or _search(query, limit)
    seen, found = set(), []
    for place in map(_result, rows):
        key = place["name"], place["country"]
        if key not in seen:
            seen.add(key)
            found.append(place)
    return found[:limit]


def places(query, near=None, limit=6):
    """Places matching a name or address, preferring ones around `near`."""
    params = {}
    if near:
        lat, lng = near
        params = {"viewbox": f"{lng - 0.4},{lat + 0.3},{lng + 0.4},{lat - 0.3}", "bounded": 1}
    rows = _search(query, limit, **params)
    return [_result(row) for row in rows]
