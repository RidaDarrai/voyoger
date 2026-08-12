"""Day-by-day trips."""

from collections import Counter

from . import db, places, planner, walk
from .geo import centre, distance_m

NEARBY_M = 40_000


def _rows(con, trip_id):
    return con.execute(
        "SELECT stops.day, places.* FROM stops JOIN places ON places.id = stops.place_id"
        " WHERE trip_id = ? ORDER BY day, position",
        (trip_id,),
    ).fetchall()


def _write(con, trip_id, days):
    """Replace a trip's stops with lists of place ids, one per day."""
    con.execute("DELETE FROM stops WHERE trip_id = ?", (trip_id,))
    con.executemany(
        "INSERT INTO stops (trip_id, place_id, day, position) VALUES (?, ?, ?, ?)",
        [(trip_id, id_, d, i) for d, ids in enumerate(days, 1) for i, id_ in enumerate(ids)],
    )


def _at(place):
    return place["lat"], place["lng"]


def nearby_saved(spot):
    return [p for p in places.everything_saved() if distance_m(_at(p), spot) < NEARBY_M]


def create(city, country, lat, lng, days, start_date=None, chosen=(), use_saved=True):
    picked = {p["id"]: p for p in (nearby_saved((lat, lng)) if use_saved else [])}
    picked.update({p["id"]: p for p in map(places.get, chosen) if p})
    planned = planner.plan(list(picked.values()), days)
    with db.connect() as con:
        id_ = db.insert(con, "trips", city=city, country=country, lat=lat, lng=lng, days=days,
                        start_date=start_date)
        _write(con, id_, [[p["id"] for p in day] for day in planned])
    return id_
