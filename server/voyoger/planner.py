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


def _length(route):
    return sum(distance_m(_at(a), _at(b)) for a, b in zip(route, route[1:]))


def order(places):
    """A short walking order: nearest next, then undo any crossings."""
    if len(places) < 3:
        return list(places)
    best = None
    for start in places:
        rest = [p for p in places if p is not start]
        route = [start]
        while rest:
            following = min(rest, key=lambda p: distance_m(_at(route[-1]), _at(p)))
            rest.remove(following)
            route.append(following)
        if best is None or _length(route) < _length(best):
            best = route
    improved = True
    while improved:
        improved = False
        for i in range(len(best) - 1):
            for j in range(i + 2, len(best) + 1):
                other = best[:i] + best[i:j][::-1] + best[j:]
                if _length(other) < _length(best) - 0.01:
                    best, improved = other, True
    return best


def plan(places, days):
    """`days` ordered lists of places. Crowded days hand their outliers to the next one."""
    groups = group(places, days)
    groups += [[] for _ in range(days - len(groups))]
    limit = max(PER_DAY, -(-len(places) // days))
    for crowded in groups:
        while len(crowded) > limit:
            open_days = [g for g in groups if len(g) < limit]
            middle = centre(map(_at, crowded))

            def cost(place, day):
                target = centre(map(_at, day)) if day else middle
                return distance_m(_at(place), target)

            place, day = min(
                ((p, d) for p in crowded for d in open_days), key=lambda pair: cost(*pair)
            )
            crowded.remove(place)
            day.append(place)
    return [order(g) for g in groups]
