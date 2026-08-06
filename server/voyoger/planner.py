"""Split places into days so that nearby ones share a day."""

from .geo import centre, distance_m

PER_DAY = 6


def _at(place):
    return place["lat"], place["lng"]


def _spread(places, count):
    """Starting points as far from each other as possible."""
    middle = centre(map(_at, places))
    seeds = [max(places, key=lambda p: distance_m(_at(p), middle))]
    while len(seeds) < count:
        seeds.append(max(places, key=lambda p: min(distance_m(_at(p), _at(s)) for s in seeds)))
    return [_at(s) for s in seeds]


def group(places, days):
    """Up to `days` groups of nearby places."""
    if not places:
        return []
    centres = _spread(places, min(days, len(places)))
    groups = []
    for _ in range(20):
        groups = [[] for _ in centres]
        for place in places:
            near = min(range(len(centres)), key=lambda i: distance_m(_at(place), centres[i]))
            groups[near].append(place)
        moved = [centre(map(_at, g)) if g else c for g, c in zip(groups, centres)]
        if moved == centres:
            break
        centres = moved
    return [g for g in groups if g]
