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
