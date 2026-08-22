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
        "noprogress": True,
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


def frames(video, seconds):
    """Evenly spaced stills as (second, base64 JPEG), for reading on-screen text."""
    if not shutil.which("ffmpeg"):
        return []
    step = max(1, (seconds or FRAMES) / FRAMES)
    folder = Path(video).parent
    subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"fps=1/{step},scale=-2:720",
         "-frames:v", str(FRAMES), "-q:v", "5", str(folder / "frame%02d.jpg")],
        check=False, timeout=120, stdin=subprocess.DEVNULL,
    )
    return [
        (round(i * step), base64.b64encode(path.read_bytes()).decode())
        for i, path in enumerate(sorted(folder.glob("frame*.jpg")))
    ]


def speech(video):
    """What is said, as (second, text). Needs the optional `speech` extra."""
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return []
    model = WhisperModel("small", compute_type="int8")
    segments, _ = model.transcribe(str(video), vad_filter=True)
    return [(int(s.start), s.text.strip()) for s in segments]
