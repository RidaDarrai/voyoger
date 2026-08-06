"""One HTTP client for the open map and photo services."""

import time

import httpx

# OpenStreetMap and Wikimedia ask every app to say who it is.
client = httpx.Client(
    headers={"User-Agent": "voyoger/0.1 (open source trip planner)"},
    timeout=20,
    follow_redirects=True,
)


def get_json(url, tries=3, **params):
    """Decoded JSON, or None when the service stays down or busy."""
    for attempt in range(tries):
        if attempt:
            time.sleep(1.5 * attempt)
        try:
            reply = client.get(url, params=params)
            if reply.status_code < 500 and reply.status_code != 429:
                reply.raise_for_status()
                data = reply.json()
                # Wikimedia reports "too busy" as a normal reply
                if not (isinstance(data, dict) and "error" in data):
                    return data
        except (httpx.TransportError, ValueError):
            continue
        except httpx.HTTPStatusError:
            return None
    return None
