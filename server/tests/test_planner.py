from voyoger.planner import group, order, plan

ALFAMA = [(38.711602, -9.130512), (38.713346, -9.133318), (38.709624, -9.13305)]
BELEM = [(38.691739, -9.215781), (38.697327, -9.20608), (38.696115, -9.194597)]
CAIS = [(38.70663, -9.145705), (38.707007, -9.143412), (38.708605, -9.146911)]


def places(*areas):
    return [
        {"id": f"{a}{i}", "lat": lat, "lng": lng}
        for a, area in enumerate(areas)
        for i, (lat, lng) in enumerate(area)
    ]


def areas(day):
    return {p["id"][0] for p in day}


def test_each_area_gets_its_own_day():
    days = group(places(ALFAMA, BELEM, CAIS), 3)
    assert sorted(len(d) for d in days) == [3, 3, 3]
    assert all(len(areas(d)) == 1 for d in days)


def test_order_does_not_zigzag():
    line = [{"id": i, "lat": 0, "lng": x} for i, x in enumerate([0, 3, 1, 2])]
    assert [p["lng"] for p in order(line)] in ([0, 1, 2, 3], [3, 2, 1, 0])


def test_plan_always_has_the_days_asked_for():
    assert [len(d) for d in plan(places(ALFAMA[:1]), 3)] == [1, 0, 0]
    assert plan([], 2) == [[], []]


def test_plan_caps_a_crowded_day():
    crowd = [{"id": i, "lat": 38.7 + i / 10000, "lng": -9.1} for i in range(9)]
    far = [{"id": 99, "lat": 38.8, "lng": -9.3}]
    days = plan(crowd + far, 2)
    assert sum(map(len, days)) == 10
    assert max(map(len, days)) <= 7


def test_plan_keeps_every_place_when_there_are_too_many():
    crowd = [{"id": i, "lat": 38.7 + i / 10000, "lng": -9.1} for i in range(15)]
    assert sum(map(len, plan(crowd, 2))) == 15
