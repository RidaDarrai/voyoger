"""Distances between coordinates. Haversine adapted from astrail-webmcp (MIT)."""

from math import asin, cos, radians, sin, sqrt

EARTH_M = 6_371_000


def distance_m(a, b):
    """Great-circle metres between two (lat, lng) pairs."""
    lat1, lng1, lat2, lng2 = map(radians, (*a, *b))
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lng2 - lng1) / 2) ** 2
    return 2 * EARTH_M * asin(sqrt(min(1.0, h)))


def centre(points):
    points = list(points)
    return (
        sum(lat for lat, _ in points) / len(points),
        sum(lng for _, lng in points) / len(points),
    )


def walk_minutes(a, b):
    """Rough walking time, for when no route is available: streets add about 30%."""
    return max(1, round(distance_m(a, b) * 1.3 / 75))
