"""One HTTP client for the open map and photo services."""

import os
import time

import httpx

# OpenStreetMap and Wikimedia ask every app to say who it is. Set USER_AGENT to
# your own name and contact before giving the server to other people.
AGENT = os.environ.get("USER_AGENT", "travel-places-app-dev/0.1")

client = httpx.Client(
    headers={"User-Agent": AGENT},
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
