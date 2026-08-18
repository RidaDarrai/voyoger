"""The Lisbon example. Everyone can browse it; `python -m voyoger.demo` also saves it as yours."""

import json
from pathlib import Path

from . import db, places, trips

EXAMPLES = json.loads((Path(__file__).parent / "examples.json").read_text(encoding="utf-8"))
DESTINATIONS = EXAMPLES["destinations"]
TRIP = EXAMPLES["trip"]


def share():
    """Offer the example under "Browse trips", once."""
    if trips.everything(shared=True):
        return
    with db.connect() as con:
        days = [[places.add(con, p, saved=False) for p in day] for day in TRIP["days"]]
        spot = {k: TRIP[k] for k in ("city", "country", "lat", "lng")}
        id_ = db.insert(con, "trips", **spot, days=len(days), shared=1)
        trips.write(con, id_, days)


def load():
    """Fill an empty app: a finished import, its saved places and a trip."""
    listed = [p for day in TRIP["days"] for p in day if p.get("found")]
    with db.connect() as con:
        for place in listed:
            places.add(con, place)
        db.insert(con, "videos", status="ready", title="Four stops in Lisbon", city="Lisbon",
                  country="Portugal", reviewed=1,
                  places=[{**p, "sure": True} for p in listed])
    trips.copy(trips.everything(shared=True)[0]["id"])


if __name__ == "__main__":
    db.setup()
    share()
    load()
    print("Loaded the Lisbon example.")
