"""Walking routes from the OpenStreetMap community's OSRM server."""

from itertools import pairwise

from .geo import walk_minutes
from .web import get_json

ROUTE = "https://routing.openstreetmap.de/routed-foot/route/v1/foot/"


def route(points):
    """Minutes for each leg and the line to draw, for (lat, lng) points in order."""
    if len(points) < 2:
        return {"legs": [], "line": [], "exact": True}
    path = ";".join(f"{lng},{lat}" for lat, lng in points)
    data = get_json(ROUTE + path, overview="full", geometries="geojson")
    if not data or data.get("code") != "Ok":
        legs = [walk_minutes(a, b) for a, b in pairwise(points)]
        return {"legs": legs, "line": points, "exact": False}
    best = data["routes"][0]
    return {
        "legs": [max(1, -(-round(leg["duration"]) // 60)) for leg in best["legs"]],
        "line": [(lat, lng) for lng, lat in best["geometry"]["coordinates"]],
        "exact": True,
    }
