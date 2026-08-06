from voyoger.dedupe import merge
from voyoger.geo import centre, distance_m, walk_minutes

CASTLE = (38.713346, -9.133318)
VIEWPOINT = (38.711602, -9.130512)


def test_distance_and_walk():
    assert 300 < distance_m(CASTLE, VIEWPOINT) < 320
    assert walk_minutes(CASTLE, VIEWPOINT) == 5
    assert walk_minutes(CASTLE, CASTLE) == 1
    assert centre([(0, 0), (2, 4)]) == (1, 2)


def place(name, at=(None, None), **more):
    return {"name": name, "lat": at[0], "lng": at[1], **more}


def test_accents_do_not_split_a_place():
    assert len(merge([place("São Jorge Castle", CASTLE), place("Sao Jorge castle", CASTLE)])) == 1


def test_chain_branches_stay_apart():
    assert len(merge([place("Manteigaria", CASTLE), place("Manteigaria", (38.6973, -9.206))])) == 2


def test_a_sure_mention_wins():
    merged = merge([place("Bica", CASTLE, sure=False), place("Bica", CASTLE, sure=True)])
    assert [p["sure"] for p in merged] == [True]
