import pytest
from fastapi.testclient import TestClient

from voyoger import api, demo, extract, geocode, importer, media, trips, walk
from voyoger.extract import Found, FoundPlace

SPOTS = {
    "Santa Luzia": (38.711602, -9.130512),
    "Castle": (38.713346, -9.133318),
    "Belém Tower": (38.691739, -9.215781),
    "Jerónimos": (38.697327, -9.20608),
}


@pytest.fixture
def client(monkeypatch, tmp_path):
    """The whole API with its own database and no network."""
    monkeypatch.setenv("DATABASE", str(tmp_path / "test.db"))
    monkeypatch.delenv("USER_AGENT", raising=False)

    def look_up(query, near=None, limit=6):
        return [
            {"name": name, "lat": at[0], "lng": at[1], "area": "Alfama", "city": "Lisbon",
             "country": "Portugal", "address": None, "type": "attraction", "hours": None}
            for name, at in SPOTS.items() if name.lower() in query.lower()
        ][:limit]

    monkeypatch.setattr(geocode, "places", look_up)
    monkeypatch.setattr(walk, "get_json", lambda *_, **__: None)
    monkeypatch.setattr(importer.worker, "submit", lambda job, *args: job(*args))
    with TestClient(api.app) as client:
        yield client


def mention(name, **more):
    base = {"name": name, "name_local": None, "kind": "Landmark", "where": "caption",
            "second": None, "quote": name, "sure": True, "about": "Nice."}
    return FoundPlace(**{**base, **more})


def add(client, name):
    lat, lng = SPOTS[name]
    body = {"name": name, "lat": lat, "lng": lng, "city": "Lisbon", "country": "Portugal"}
    return client.post("/places", json=body).json()["id"]


LISBON = {"city": "Lisbon", "country": "Portugal", "lat": 38.7077, "lng": -9.1366, "days": 2}


def test_import_review_and_save(client, monkeypatch):
    reply = Found(title="Lisbon", city="Lisbon", country="Portugal",
                  places=[mention("Castle"), mention("Castle"), mention("Nowhere")])
    monkeypatch.setattr(extract, "ask", lambda *_: reply)
    video = client.post("/imports", json={"caption": "Castle, Nowhere"}).json()
    assert video["status"] == "ready"
    assert [(p["name"], p["sure"]) for p in video["places"]] == [("Castle", True), ("Nowhere", False)]
    assert client.get("/imports/latest").json()["id"] == video["id"]

    save = f"/imports/{video['id']}/save"
    assert client.post(save, json={"picks": [{"index": 1}]}).status_code == 422
    assert client.post(save, json={"picks": [{"index": 9}]}).status_code == 422
    fixed = {"name": "Jerónimos", "lat": 38.697327, "lng": -9.20608}
    picks = [{"index": 0}, {"index": 1, "fixed": fixed}]
    assert len(client.post(save, json={"picks": picks}).json()) == 2
    client.post(save, json={"picks": picks})
    assert [p["name"] for p in client.get("/places").json()] == ["Castle", "Jerónimos"]


def test_a_private_video_can_be_rescued_with_its_caption(client, monkeypatch):
    def refuse(*_):
        raise media.VideoError("It may be private.")

    monkeypatch.setattr(media, "fetch", refuse)
    reply = Found(title="Lisbon", city=None, country=None, places=[mention("Castle")])
    monkeypatch.setattr(extract, "ask", lambda *_: reply)
    video = client.post("/imports", json={"text": "https://www.instagram.com/reel/AbC/"}).json()
    assert (video["status"], video["error"]) == ("unopened", "It may be private.")
    video = client.post(f"/imports/{video['id']}/retry", json={"caption": "Castle"}).json()
    assert (video["status"], video["error"]) == ("ready", None)
    assert video["places"][0]["video_url"] == "https://www.instagram.com/reel/AbC"


def test_a_failed_import_can_run_again(client, monkeypatch):
    def refuse(*_):
        raise extract.ExtractError("The server can't reach Claude.")

    monkeypatch.setattr(extract, "ask", refuse)
    video = client.post("/imports", json={"caption": "Castle"}).json()
    assert video["status"] == "failed"
    reply = Found(title="Lisbon", city=None, country=None, places=[mention("Castle")])
    monkeypatch.setattr(extract, "ask", lambda *_: reply)
    retry = f"/imports/{video['id']}/retry"
    assert client.post(retry, json={}).json()["places"][0]["sure"]
    assert client.post(retry, json={}).status_code == 409


def test_other_links_are_refused(client):
    assert client.post("/imports", json={"text": "https://example.com/reel/1"}).status_code == 422


def test_trip_groups_saved_places(client):
    for name in SPOTS:
        add(client, name)
    trip = client.post("/trips", json=LISBON).json()
    days = [{p["name"] for p in d["stops"]} for d in trip["days"]]
    assert {"Santa Luzia", "Castle"} in days and {"Belém Tower", "Jerónimos"} in days
    assert all(len(d["legs"]) == 1 and d["walking"] > 0 for d in trip["days"])
    assert client.get("/trips").json()[0]["stops"] == 4


def test_new_places_join_the_closest_day(client):
    add(client, "Santa Luzia")
    add(client, "Belém Tower")
    trip = client.post("/trips", json=LISBON).json()
    new = {"place_ids": [add(client, "Castle"), add(client, "Jerónimos")]}
    trip = client.post(f"/trips/{trip['id']}/places", json=new).json()
    assert {"Santa Luzia", "Castle"} in [{p["name"] for p in d["stops"]} for d in trip["days"]]


def test_a_far_place_gets_an_empty_day(client):
    add(client, "Castle")
    trip = client.post("/trips", json=LISBON).json()
    new = {"place_ids": [add(client, "Belém Tower")]}
    trip = client.post(f"/trips/{trip['id']}/places", json=new).json()
    assert [len(d["stops"]) for d in trip["days"]] == [1, 1]


def test_adding_to_a_trip_without_stops(client):
    trip = client.post("/trips", json={**LISBON, "use_saved": False}).json()
    new = {"place_ids": [add(client, "Castle")]}
    trip = client.post(f"/trips/{trip['id']}/places", json=new).json()
    assert sum(len(d["stops"]) for d in trip["days"]) == 1


def test_edit_copy_and_delete(client):
    castle, view = add(client, "Castle"), add(client, "Santa Luzia")
    trip = client.post("/trips", json=LISBON).json()
    url = f"/trips/{trip['id']}"
    edited = client.put(f"{url}/days", json={"days": [[view, view, 999], [castle, view]]}).json()
    assert [[p["id"] for p in d["stops"]] for d in edited["days"]] == [[view], [castle]]
    copied = client.post(f"{url}/copy").json()
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    assert len(client.get(f"/trips/{copied['id']}").json()["days"]) == 2


def test_like_and_unsave(client):
    id_ = add(client, "Castle")
    changed = client.patch(f"/places/{id_}", json={"liked": True, "saved": False}).json()
    assert changed["liked"] and not changed["saved"]
    assert client.get("/places").json() == []
    assert client.patch("/places/99", json={"liked": True}).status_code == 404


def test_estimated_routes_are_not_kept(client, monkeypatch):
    add(client, "Castle")
    add(client, "Santa Luzia")
    trip = client.post("/trips", json={**LISBON, "days": 1}).json()
    monkeypatch.setattr(
        trips.walk, "route", lambda _: {"legs": [42], "line": [[0, 0]], "exact": True}
    )
    assert client.get(f"/trips/{trip['id']}").json()["days"][0]["walking"] == 42


def test_the_example_can_be_browsed_and_loaded(client):
    assert client.get("/places").json() == [] and client.get("/trips").json() == []
    shared = client.get("/trips", params={"shared": True}).json()
    assert [t["stops"] for t in shared] == [11]
    before = len(client.get("/explore").json()["places"])
    demo.share()
    demo.load()
    assert len(client.get("/trips", params={"shared": True}).json()) == 1
    assert len(client.get("/places").json()) == 4
    assert len(client.get("/imports/latest").json()["places"]) == 4
    explore = client.get("/explore").json()["places"]
    assert before == 6 and not any(p["saved"] for p in explore)
    photo = explore[0]["photos"][0]
    assert client.get(photo["url"]).status_code == 200


def test_profile(client):
    assert client.get("/profile").json() == {"name": "", "home": ""}
    client.put("/profile", json={"name": "Alex", "home": "Lisbon"})
    client.put("/profile", json={"name": "Sam", "home": "Porto"})
    assert client.get("/profile").json() == {"name": "Sam", "home": "Porto"}
