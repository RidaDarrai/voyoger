"""One HTTP client for the open map and photo services."""

import httpx

# OpenStreetMap and Wikimedia ask every app to say who it is.
client = httpx.Client(
    headers={"User-Agent": "voyoger/0.1 (open source trip planner)"},
    timeout=20,
    follow_redirects=True,
)


def get_json(url, **params):
    """Decoded JSON, or None when the service is down or busy."""
    try:
        reply = client.get(url, params=params)
        reply.raise_for_status()
        data = reply.json()
    except (httpx.HTTPError, ValueError):
        return None
    return None if isinstance(data, dict) and "error" in data else data
