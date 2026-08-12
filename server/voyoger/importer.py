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
        id_ = db.insert(con, "videos", url=url, status="caption")
    worker.submit(_run, id_, url, caption)
    return id_


def retry(id_, caption):
    _save(id_, status="caption", error=None)
    worker.submit(_run, id_, get(id_)["url"], caption)


def _run(id_, url, caption):
    try:
        found = _read(id_, url, caption)
        listed = [_candidate(p, url) for p in found.places]
        _save(id_, status="matching", title=found.title, city=found.city,
              country=found.country, places=listed)
        _save(id_, status="ready", places=match(listed, found.city, found.country))
    except (media.VideoError, extract.ExtractError) as error:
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
