import pytest

from voyoger.hours import readable


@pytest.mark.parametrize(
    "raw, text",
    [
        ("Mo-Su 09:00-18:00", "Every day, 09:00 to 18:00"),
        ("Tu-Su 10:00-18:00; Mo off", "Tue to Sun, 10:00 to 18:00\nMon closed"),
        ("Mo-Fr 09:00-12:00,14:00-18:00; PH off", "Mon to Fri, 09:00 to 12:00, 14:00 to 18:00"),
        ("24/7", "Open all day, every day"),
        ("", None),
        (None, None),
    ],
)
def test_readable(raw, text):
    assert readable(raw) == text
