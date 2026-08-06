"""Get the caption, still frames and speech out of a shared video."""

import base64
import shutil
import subprocess
from pathlib import Path

import yt_dlp

MAX_SECONDS = 600
FRAMES = 14


class VideoError(Exception):
    """The video could not be read; the message is safe to show."""


def fetch(url, folder):
    """Download the video into `folder`. Returns its caption, title, length and file."""
    options = {
        "format": "best[height<=720]/best",
        "outtmpl": str(Path(folder) / "video.%(ext)s"),
        "max_filesize": 100_000_000,
        "match_filter": yt_dlp.utils.match_filter_func(f"duration <=? {MAX_SECONDS}"),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "socket_timeout": 20,
    }
    try:
        with yt_dlp.YoutubeDL(options) as ydl:
            info = ydl.extract_info(url, download=True)
    except yt_dlp.utils.DownloadError as error:
        raise VideoError("We couldn't open that video. It may be private.") from error
    files = list(Path(folder).glob("video.*"))
    return {
        "caption": info.get("description") or "",
        "title": info.get("title") or "",
        "seconds": info.get("duration") or 0,
        "file": files[0] if files else None,
    }
