"""The HTTP API the app talks to."""

from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import db, demo, geocode, importer, links, places, trips
from .extract import Kind

HERE = Path(__file__).parent


@asynccontextmanager
async def lifespan(_):
    db.setup()
    demo.share()
    importer.recover()
    yield


app = FastAPI(title="voyoger", lifespan=lifespan)
# The web build runs on another port of the same machine.
app.add_middleware(
    CORSMiddleware, allow_origin_regex=r"http://localhost:\d+", allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/photos", StaticFiles(directory=HERE / "photos"), name="photos")

Text = Annotated[str, Field(min_length=1, max_length=200)]
Lat = Annotated[float, Field(ge=-90, le=90)]
Lng = Annotated[float, Field(ge=-180, le=180)]


def found(thing):
    if thing is None:
        raise HTTPException(404, "Not found")
    return thing


@app.get("/health")
def health():
    return {"ok": True}


class NewPlace(BaseModel):
    name: Text
    kind: Kind = "Landmark"
    lat: Lat
    lng: Lng
    area: str | None = None
    city: str | None = None
    country: str | None = None
    address: str | None = None
    hours: str | None = None


class PlaceChange(BaseModel):
    saved: bool | None = None
    liked: bool | None = None


@app.get("/places")
def saved_places():
    return places.everything_saved()


@app.post("/places", status_code=201)
def add_place(place: NewPlace):
    ready = places.with_photo(place.model_dump())
    with db.connect() as con:
        id_ = places.add(con, ready)
    return places.get(id_)


@app.get("/places/{id_}")
def one_place(id_: int):
    return found(places.get(id_))


@app.patch("/places/{id_}")
def change_place(id_: int, change: PlaceChange):
    found(places.get(id_))
    with db.connect() as con:
        db.update(con, "places", id_, **change.model_dump(exclude_none=True))
    return places.get(id_)


@app.get("/search/destinations")
def search_destinations(q: Annotated[str, Query(min_length=2, max_length=100)]):
    ours = places.everything_saved()
    return [
        {**d, "saved": sum(p["city"] == d["name"] and p["country"] == d["country"] for p in ours)}
        for d in geocode.destinations(q)
    ]


@app.get("/search/places")
def search_places(
    q: Annotated[str, Query(min_length=2, max_length=200)],
    lat: float | None = None,
    lng: float | None = None,
):
    near = None if lat is None or lng is None else (lat, lng)
    return places.search(q, near)


class NewImport(BaseModel):
    text: Annotated[str, Field(max_length=5000)] = ""
    caption: Annotated[str | None, Field(max_length=5000)] = None


class Retry(BaseModel):
    caption: Annotated[str | None, Field(min_length=1, max_length=5000)] = None


@app.post("/imports", status_code=202)
def start_import(new: NewImport):
    url = links.find(new.text)
    if not url and not new.caption:
        raise HTTPException(422, "That isn't an Instagram or TikTok video link.")
    return importer.get(importer.start(url, new.caption))


@app.get("/imports/latest")
def latest_import():
    return importer.latest()


@app.get("/imports/{id_}")
def one_import(id_: int):
    return found(importer.get(id_))


@app.post("/imports/{id_}/retry", status_code=202)
def retry_import(id_: int, again: Retry):
    if found(importer.get(id_))["status"] not in ("failed", "unopened"):
        raise HTTPException(409, "This video is still being read.")
    importer.retry(id_, again.caption)
    return importer.get(id_)


class Pick(BaseModel):
    """A reviewed place: its position in the import, and the right match if it was fixed."""

    index: Annotated[int, Field(ge=0)]
    fixed: NewPlace | None = None


class SaveImport(BaseModel):
    picks: Annotated[list[Pick], Field(max_length=100)]
    added: Annotated[list[NewPlace], Field(max_length=50)] = []


@app.post("/imports/{id_}/save")
def save_import(id_: int, choice: SaveImport):
    listed = found(importer.get(id_))["places"]
    chosen = []
    for pick in choice.picks:
        if pick.index >= len(listed):
            raise HTTPException(422, "That place isn't in this video.")
        place = listed[pick.index]
        if pick.fixed:
            place = {**place, **pick.fixed.model_dump(exclude_none=True)}
        if place["lat"] is None:
            raise HTTPException(422, f"{place['name']} needs a match on the map first.")
        chosen.append(place)
    chosen += [p.model_dump() for p in choice.added]
    with db.connect() as con:
        db.update(con, "videos", id_, reviewed=1)
        return [places.add(con, p) for p in chosen]


class NewTrip(BaseModel):
    city: Text
    country: str | None = None
    lat: Lat
    lng: Lng
    days: Annotated[int, Field(ge=1, le=30)]
    start_date: date | None = None
    use_saved: bool = True
    place_ids: list[int] = []


class TripPlaces(BaseModel):
    place_ids: list[int]
    day: Annotated[int | None, Field(ge=1, le=30)] = None


class TripEdit(BaseModel):
    days: Annotated[list[list[int]], Field(min_length=1, max_length=30)]


@app.get("/trips")
def all_trips(shared: bool = False):
    return trips.everything(shared)


@app.post("/trips", status_code=201)
def new_trip(new: NewTrip):
    id_ = trips.create(
        new.city, new.country, new.lat, new.lng, new.days,
        new.start_date and new.start_date.isoformat(), new.place_ids, new.use_saved,
    )
    return trips.get(id_)


@app.get("/trips/{id_}")
def one_trip(id_: int):
    return found(trips.get(id_))


@app.post("/trips/{id_}/places")
def add_to_trip(id_: int, new: TripPlaces):
    trip = found(trips.get(id_))
    if new.day is None:
        trips.add_places(id_, new.place_ids)
    elif new.day > len(trip["days"]):
        raise HTTPException(422, "This trip doesn't have that day.")
    else:
        for place_id in new.place_ids:
            found(places.get(place_id))
            trips.add_to_day(id_, place_id, new.day)
    return trips.get(id_)


@app.put("/trips/{id_}/days")
def edit_trip(id_: int, edit: TripEdit):
    found(trips.get(id_))
    trips.rearrange(id_, edit.days)
    return trips.get(id_)


@app.post("/trips/{id_}/copy", status_code=201)
def copy_trip(id_: int):
    found(trips.get(id_))
    return trips.get(trips.copy(id_))


@app.delete("/trips/{id_}", status_code=204)
def delete_trip(id_: int):
    trips.delete(id_)


@app.get("/explore")
def explore():
    """Destinations to look at, and good places you haven't saved."""
    with db.connect() as con:
        rows = con.execute(
            "SELECT places.* FROM places JOIN stops ON place_id = places.id"
            " JOIN trips ON trips.id = trip_id"
            " WHERE shared = 1 AND saved = 0 ORDER BY places.id LIMIT 6"
        ).fetchall()
    return {"destinations": demo.DESTINATIONS, "places": [places.show(r) for r in rows]}


class Profile(BaseModel):
    name: Annotated[str, Field(max_length=60)] = ""
    home: Annotated[str, Field(max_length=80)] = ""


@app.get("/profile")
def profile() -> Profile:
    with db.connect() as con:
        row = con.execute("SELECT name, home FROM profile").fetchone()
    return Profile(**(row or {}))


@app.put("/profile")
def change_profile(new: Profile) -> Profile:
    with db.connect() as con:
        con.execute("INSERT OR REPLACE INTO profile VALUES (1, ?, ?)", (new.name, new.home))
    return new
