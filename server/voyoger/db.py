"""SQLite storage. One small file, no setup."""

import json
import os
import sqlite3
from contextlib import contextmanager

SCHEMA = """
CREATE TABLE IF NOT EXISTS places (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'Landmark',
    area TEXT, city TEXT, country TEXT,
    lat REAL NOT NULL, lng REAL NOT NULL,
    address TEXT, hours TEXT, price TEXT, about TEXT,
    photos TEXT NOT NULL DEFAULT '[]',
    video_url TEXT, found TEXT,
    saved INTEGER NOT NULL DEFAULT 1,
    liked INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY,
    url TEXT, caption TEXT, status TEXT NOT NULL, error TEXT, title TEXT,
    city TEXT, country TEXT,
    places TEXT NOT NULL DEFAULT '[]',
    reviewed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY,
    city TEXT NOT NULL, country TEXT,
    lat REAL NOT NULL, lng REAL NOT NULL,
    days INTEGER NOT NULL, start_date TEXT,
    shared INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS stops (
    trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    place_id INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    day INTEGER NOT NULL, position INTEGER NOT NULL,
    PRIMARY KEY (trip_id, place_id)
);
CREATE TABLE IF NOT EXISTS routes (path TEXT PRIMARY KEY, route TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT, home TEXT);
"""

JSON_COLUMNS = {"photos", "found", "places", "route"}


def _row(cursor, values):
    row = dict(zip((c[0] for c in cursor.description), values, strict=True))
    for key in JSON_COLUMNS & row.keys():
        row[key] = json.loads(row[key]) if row[key] else None
    return row


@contextmanager
def connect():
    """A connection that commits when the block succeeds."""
    db = sqlite3.connect(os.environ.get("DATABASE", "voyoger.db"), timeout=10)
    db.row_factory = _row
    db.execute("PRAGMA foreign_keys = ON")
    try:
        with db:
            yield db
    finally:
        db.close()


def setup():
    with connect() as db:
        db.executescript(SCHEMA)


def _pack(values):
    return [
        json.dumps(v, ensure_ascii=False) if k in JSON_COLUMNS and v is not None else v
        for k, v in values.items()
    ]


def insert(db, table, **values):
    """Column names come from our own code, never from a request."""
    marks = ", ".join("?" * len(values))
    sql = f"INSERT INTO {table} ({', '.join(values)}) VALUES ({marks})"
    return db.execute(sql, _pack(values)).lastrowid


def update(db, table, id_, **values):
    if values:
        columns = ", ".join(f"{k} = ?" for k in values)
        db.execute(f"UPDATE {table} SET {columns} WHERE id = ?", [*_pack(values), id_])
