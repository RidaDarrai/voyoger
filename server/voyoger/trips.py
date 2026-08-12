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


def _route(stops):
    """Real walking routes are kept, so a trip opens quickly the next time."""
    points = [_at(p) for p in stops]
    if len(points) < 2:
        return {"legs": [], "line": []}
    path = str(points)
    with db.connect() as con:
        known = con.execute("SELECT route FROM routes WHERE path = ?", (path,)).fetchone()
    if known:
        return known["route"]
    found = walk.route(points)
    if found.pop("exact"):
        with db.connect() as con:
            db.insert(con, "routes", path=path, route=found)
    return found


def get(id_):
    with db.connect() as con:
        trip = con.execute("SELECT * FROM trips WHERE id = ?", (id_,)).fetchone()
        rows = _rows(con, id_)
    if not trip:
        return None
    days = []
    for number in range(1, trip["days"] + 1):
        stops = [places.show(r) for r in rows if r["day"] == number]
        areas = Counter(p["area"] or p["city"] for p in stops if p["area"] or p["city"])
        route = _route(stops)
        days.append({
            "day": number, "area": areas.most_common(1)[0][0] if areas else None,
            "stops": stops, "walking": sum(route["legs"]), **route,
        })
    return {**trip, "days": days}


def everything(shared=False):
    with db.connect() as con:
        return con.execute(
            "SELECT trips.*, count(stops.place_id) AS stops FROM trips"
            " LEFT JOIN stops ON trip_id = trips.id WHERE shared = ?"
            " GROUP BY trips.id ORDER BY trips.id DESC",
            (int(shared),),
        ).fetchall()


def add_places(id_, new):
    """Put each place on the day that is already closest to it."""
    trip = get(id_)
    days = [d["stops"] for d in trip["days"]]
    here = {p["id"] for day in days for p in day}
    for place in filter(None, map(places.get, new)):
        if place["id"] in here:
            continue
        here.add(place["id"])
        busy = [d for d in days if d]
        near = min(busy, key=lambda d: distance_m(_at(place), centre(map(_at, d))), default=None)
        free = next((d for d in days if not d), None)
        far = near is None or distance_m(_at(place), centre(map(_at, near))) > 2500
        (free if far and free is not None else near).append(place)
    with db.connect() as con:
        _write(con, id_, [[p["id"] for p in planner.order(d)] for d in days])


def add_to_day(id_, place_id, day):
    with db.connect() as con:
        con.execute("DELETE FROM stops WHERE trip_id = ? AND place_id = ?", (id_, place_id))
        con.execute(
            "INSERT INTO stops SELECT ?, ?, ?, coalesce(max(position), -1) + 1 FROM stops"
            " WHERE trip_id = ? AND day = ?",
            (id_, place_id, day, id_, day),
        )


def rearrange(id_, days):
    """Save an edited trip: lists of place ids, one per day. Only stops of this trip count."""
    with db.connect() as con:
        ours = {r["id"] for r in _rows(con, id_)}
        kept = [[p for p in dict.fromkeys(day) if p in ours] for day in days]
        seen = set()
        for day in kept:
            day[:] = [p for p in day if p not in seen]
            seen.update(day)
        _write(con, id_, kept)
        db.update(con, "trips", id_, days=len(days))


def copy(id_):
    """Your own editable copy of a shared trip."""
    with db.connect() as con:
        trip = con.execute("SELECT * FROM trips WHERE id = ?", (id_,)).fetchone()
        new = db.insert(con, "trips", **{**trip, "id": None, "shared": 0, "start_date": None})
        con.execute(
            "INSERT INTO stops SELECT ?, place_id, day, position FROM stops WHERE trip_id = ?",
            (new, id_),
        )
    return new


def delete(id_):
    with db.connect() as con:
        con.execute("DELETE FROM trips WHERE id = ?", (id_,))
