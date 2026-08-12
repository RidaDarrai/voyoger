"""The HTTP API the app talks to."""

from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import db, geocode, importer, links, places, trips
from .extract import Kind

HERE = Path(__file__).parent


@asynccontextmanager
async def lifespan(_):
    db.setup()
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
