"""From a shared video to a list of places to review."""

import logging
import tempfile
from concurrent.futures import ThreadPoolExecutor

from . import db, dedupe, extract, geocode, media, places

log = logging.getLogger(__name__)
worker = ThreadPoolExecutor(max_workers=2, thread_name_prefix="import")


def get(id_):
    with db.connect() as con:
        return con.execute("SELECT * FROM videos WHERE id = ?", (id_,)).fetchone()


def latest():
    """The last video that has places."""
    with db.connect() as con:
        return con.execute(
            "SELECT * FROM videos WHERE status = 'ready' AND places != '[]' ORDER BY id DESC"
        ).fetchone()


def _save(id_, **values):
    with db.connect() as con:
        db.update(con, "videos", id_, **values)


def start(url, caption=None):
    """Queue a video and return its id. A pasted caption skips the download."""
    with db.connect() as con:
        id_ = db.insert(con, "videos", url=url, caption=caption, status="caption")
    worker.submit(_run, id_, url, caption)
    return id_


def retry(id_, caption=None):
    """Read a video again, from a pasted caption if there is one."""
    if caption:
        _save(id_, caption=caption)
    _save(id_, status="caption", error=None)
    video = get(id_)
    worker.submit(_run, id_, video["url"], video["caption"])


def _run(id_, url, caption):
    try:
        found = _read(id_, url, caption)
        listed = [_candidate(p, url) for p in found.places]
        _save(id_, status="matching", title=found.title, city=found.city,
              country=found.country, places=listed)
        _save(id_, status="ready", places=match(listed, found.city, found.country))
    except media.VideoError as error:
        # Only this one can be solved by pasting the caption
        _save(id_, status="unopened", error=str(error))
    except extract.ExtractError as error:
        _save(id_, status="failed", error=str(error))
    except Exception:
        log.exception("import %s failed", id_)
        _save(id_, status="failed", error="Something went wrong with this video.")


def _read(id_, url, caption):
    if caption:
        _save(id_, status="watching")
        return extract.read_video(caption)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        video = media.fetch(url, folder)
        _save(id_, status="watching")
        said, shown = [], []
        if video["file"]:
            shown = media.frames(video["file"], video["seconds"])
            said = media.speech(video["file"])
        return extract.read_video(video["caption"] or video["title"], said, shown)


def _candidate(place, url):
    return {
        "name": place.name, "name_local": place.name_local, "kind": place.kind,
        "about": place.about, "sure": place.sure, "video_url": url,
        "found": {"where": place.where, "second": place.second},
        "lat": None, "lng": None, "photos": [],
    }


def locate(place, city, country):
    """Put a candidate on the map. Without a match it stays in the list, marked unsure."""
    for name in filter(None, (place.get("name_local"), place["name"])):
        query = ", ".join(filter(None, (name, city, country)))
        if results := geocode.places(query, limit=1):
            spot = places.describe(results[0])
            spot = {k: v for k, v in spot.items() if k not in ("name", "kind")}
            return {**place, **spot}
    return {**place, "city": city, "country": country, "sure": False}


def match(listed, city, country):
    located = dedupe.merge([locate(p, city, country) for p in listed])
    with ThreadPoolExecutor(max_workers=3) as pool:
        return list(pool.map(places.with_photo, located))


def recover():
    """Imports that were running when the server stopped will not finish."""
    with db.connect() as con:
        con.execute(
            "UPDATE videos SET status = 'failed', error = 'The server restarted. Try again.'"
            " WHERE status NOT IN ('ready', 'failed', 'unopened')"
        )
