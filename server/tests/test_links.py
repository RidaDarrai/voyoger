import pytest

from voyoger.links import canonical, find


@pytest.mark.parametrize(
    "url, expected",
    [
        ("https://www.instagram.com/reel/AbC_1-2/?igsh=x", "https://www.instagram.com/reel/AbC_1-2"),
        ("https://instagram.com/reels/AbC/", "https://www.instagram.com/reel/AbC"),
        ("https://www.instagram.com/someone/reel/AbC/", "https://www.instagram.com/reel/AbC"),
        ("https://www.instagram.com/tv/AbC", "https://www.instagram.com/p/AbC"),
        ("https://www.tiktok.com/@a.b/video/123?lang=en", "https://www.tiktok.com/@a.b/video/123"),
        ("https://vm.tiktok.com/ZM123/", "https://vm.tiktok.com/ZM123/"),
    ],
)
def test_supported_links(url, expected):
    assert canonical(url) == expected


@pytest.mark.parametrize(
    "url",
    [
        "https://www.instagram.com/someone/",
        "https://instagram.com.evil.test/reel/AbC",
        "https://user@www.instagram.com/reel/AbC",
        "file:///etc/passwd",
        "http://localhost:8000/reel/AbC",
        "http://[bad/reel/AbC",
        "",
    ],
)
def test_everything_else_is_refused(url):
    assert canonical(url) is None


def test_find_ignores_the_words_around_a_link():
    text = "Look at this! https://www.instagram.com/reel/AbC/?igsh=1."
    assert find(text) == "https://www.instagram.com/reel/AbC"
    assert find("no link here") is None
