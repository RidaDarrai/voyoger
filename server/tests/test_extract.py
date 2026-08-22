import pytest

from voyoger import extract
from voyoger.extract import Found, FoundPlace, backed_up, read_video

CAPTION = "Save this!\nSanta Luzia,  Pastéis de Belém and more"


def found(**more):
    base = {
        "name": "Santa Luzia viewpoint", "name_local": None, "kind": "Viewpoint",
        "where": "caption", "second": None, "quote": "santa luzia, Pastéis", "sure": True,
        "about": "A terrace.",
    }
    return FoundPlace(**{**base, **more})


def test_quotes_ignore_case_and_spacing():
    assert backed_up(found(), CAPTION, [])


def test_invented_quotes_are_caught():
    assert not backed_up(found(quote="Time Out Market"), CAPTION, [])
    assert not backed_up(found(quote=" "), CAPTION, [])


def test_speech_quotes_are_checked_against_speech():
    said = [(12, "then walk up to the castle")]
    assert backed_up(found(where="speech", quote="up to the castle"), CAPTION, said)
    assert not backed_up(found(where="speech", quote="Santa Luzia"), CAPTION, said)


def test_an_unbacked_place_is_kept_but_unsure(monkeypatch):
    reply = Found(title="Lisbon", city="Lisbon", country="Portugal", places=[found(quote="nope")])
    monkeypatch.setattr(extract, "ask", lambda *_: reply)
    assert [p.sure for p in read_video(CAPTION).places] == [False]


def test_missing_sign_in_is_explained(monkeypatch):
    client = extract.anthropic.Anthropic

    def signed_out():
        real = client(api_key="unused", base_url="http://localhost:1")
        real.api_key = None
        return real

    monkeypatch.setattr(extract.anthropic, "Anthropic", signed_out)
    with pytest.raises(extract.ExtractError, match="isn't signed in"):
        extract.ask(Found, "", "")
