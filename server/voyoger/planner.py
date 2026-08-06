"""Split places into days so that nearby ones share a day."""

from itertools import combinations, pairwise

from .geo import distance_m


def _at(place):
    return place["lat"], place["lng"]


def _apart(group, other):
    """Average distance between two groups."""
    return sum(distance_m(_at(a), _at(b)) for a in group for b in other) / len(group) / len(other)


def group(places, days):
    """At most `days` groups, made by joining the closest ones first.

    No day takes more than one and a half times its fair share, otherwise one busy
    neighbourhood swallows the next while a spread-out one is split over two days.
    """
    groups = [[p] for p in places]
    limit = max(-(-len(places) // days), int(1.5 * len(places) / days))
    while len(groups) > days:
        pairs = list(combinations(groups, 2))
        fitting = [(a, b) for a, b in pairs if len(a) + len(b) <= limit]
        a, b = min(fitting or pairs, key=lambda pair: _apart(*pair))
        groups = [g for g in groups if g is not a and g is not b] + [a + b]
    return groups


def _length(route):
    return sum(distance_m(_at(a), _at(b)) for a, b in pairwise(route))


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
    """`days` ordered lists of places; the last ones are empty when places run out."""
    groups = sorted(group(places, days), key=len, reverse=True)
    return [order(g) for g in groups] + [[] for _ in range(days - len(groups))]
