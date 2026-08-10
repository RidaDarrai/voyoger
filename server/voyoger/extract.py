"""Ask Claude which places a video is about."""

from typing import Literal

import anthropic
from pydantic import BaseModel, Field, ValidationError

MODEL = "claude-opus-5-6"

KINDS = {
    "Viewpoint": "views",
    "Landmark": "sights",
    "Museum": "sights",
    "Beach": "sights",
    "Park": "sights",
    "Restaurant": "food",
    "Cafe": "food",
    "Bakery": "food",
    "Food hall": "food",
    "Bar": "nightlife",
    "Nightlife": "nightlife",
    "Shop": "sights",
    "Hotel": "sights",
}
Kind = Literal[tuple(KINDS)]


class FoundPlace(BaseModel):
    name: str = Field(description="The name people search for on a map")
    name_local: str | None = Field(description="The name in the local language, if different")
    kind: Kind
    where: Literal["caption", "speech", "screen"] = Field(description="Where it was found")
    second: int | None = Field(description="When it is said or shown, null for the caption")
    quote: str = Field(description="The exact words that mention it, copied character by character")
    sure: bool = Field(description="False when it is unclear which real place this is")
    about: str = Field(description="One short, factual sentence for a traveller")


class Found(BaseModel):
    title: str = Field(description="A short title for the video, such as '5 spots in Lisbon'")
    city: str | None
    country: str | None
    places: list[FoundPlace]


class ExtractError(Exception):
    """Nothing usable came back; the message is safe to show."""
