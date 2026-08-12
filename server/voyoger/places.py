"""Saved places."""

from . import commons, db, geocode
from .extract import KINDS
from .hours import readable

COLUMNS = (
    "name", "kind", "area", "city", "country", "lat", "lng", "address", "hours", "price",
    "about", "photos", "video_url", "found",
)
# OpenStreetMap types that say what a place is
OSM_KINDS = {
    "viewpoint": "Viewpoint", "museum": "Museum", "gallery": "Museum", "beach": "Beach",
    "park": "Park", "garden": "Park", "restaurant": "Restaurant", "fast_food": "Restaurant",
    "cafe": "Cafe", "bakery": "Bakery", "pastry": "Bakery", "food_court": "Food hall",
    "marketplace": "Food hall", "bar": "Bar", "pub": "Bar", "nightclub": "Nightlife",
    "hotel": "Hotel", "hostel": "Hotel",
}


def show(place):
    """A stored place as the app gets it."""
    return {**place, "group": KINDS.get(place["kind"], "sights"),
            "saved": bool(place["saved"]), "liked": bool(place["liked"])}


def everything_saved():
    with db.connect() as con:
        rows = con.execute("SELECT * FROM places WHERE saved = 1 ORDER BY id").fetchall()
    return [show(row) for row in rows]


def get(id_):
    with db.connect() as con:
        row = con.execute("SELECT * FROM places WHERE id = ?", (id_,)).fetchone()
    return show(row) if row else None


def add(con, place, saved=True):
    """Store a place once; adding it again returns the one we have."""
    known = con.execute(
        "SELECT id FROM places WHERE name = ? AND abs(lat - ?) < 0.003 AND abs(lng - ?) < 0.003",
        (place["name"], place["lat"], place["lng"]),
    ).fetchone()
    if known:
        if saved:
            db.update(con, "places", known["id"], saved=1)
        return known["id"]
    values = {k: place[k] for k in COLUMNS if place.get(k) is not None}
    return db.insert(con, "places", saved=int(saved), **values)


def describe(result):
    """A map search result in the shape we store."""
    return {
        **{k: result[k] for k in ("name", "lat", "lng", "area", "city", "country", "address")},
        "kind": OSM_KINDS.get(result["type"], "Landmark"),
        "hours": readable(result["hours"]),
    }


def search(query, near=None):
    return [describe(r) for r in geocode.places(query, near)]


def with_photo(place):
    if place.get("photos"):
        return place
    found = commons.photo(" ".join(filter(None, (place["name"], place.get("city")))))
    return {**place, "photos": [found] if found else []}
