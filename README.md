# voyoger

Share a reel or TikTok, and voyoger finds the places in it, puts them on a real map and plans
them into days you can walk.

- `app/` is the Android app, made with Expo and React Native. It also runs in a browser.
- `server/` reads the videos and stores your places and trips, made with FastAPI and SQLite.
- `design/` has the mockups.

## Run it

You need Node 22 or newer, [uv](https://docs.astral.sh/uv/) and ffmpeg.

Start the server:

```
cd server
uv sync
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
uv run python -m voyoger.demo   # optional, fills the app with the Lisbon example
uv run uvicorn voyoger.api:app --host 0.0.0.0
```

Then start the app in another terminal:

```
cd app
npm install
npm run web        # in a browser
npm run android    # on a phone or emulator, needs Android Studio
```

The Android build needs Java 17: set `JAVA_HOME` to a JDK 17 and `ANDROID_HOME` to your Android SDK.
If Gradle stops with "Unable to establish loopback connection" on Windows, set `JAVA_TOOL_OPTIONS`
to `-Djdk.net.unixdomain.tmpdir=C:/none`, a folder that doesn't exist, so that Java uses TCP.

Sharing from Instagram and TikTok needs the `npm run android` build; Expo Go can't receive it.

## Settings

| Variable | Where | What it does |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | server | Signs in to Claude, if you don't use `ant auth login` |
| `DATABASE` | server | Database file, `voyoger.db` by default |
| `USER_AGENT` | server | Your app name and contact, such as `my-trips/1.0 (me@example.com)`. Needed for place photos |
| `EXPO_PUBLIC_API_URL` | app | Server address, when it isn't on the same computer as Expo |
| `EXPO_PUBLIC_USER_AGENT` | app | Your app name, sent to OpenStreetMap with map requests |

To also understand what people say in a video, install the speech model with
`uv sync --extra speech`. Without it, voyoger uses the caption and on-screen text.

## How a video becomes places

1. yt-dlp downloads the video, and ffmpeg takes up to 14 still frames.
2. Claude lists the places, each with the words that mention it. A place whose quote isn't
   really in the caption or speech is marked unsure.
3. Nominatim finds each place on the map, and repeated mentions are merged.
4. You untick, fix or add places. Nothing is saved before that.

## Before other people use it

There are no accounts: everyone who can reach the server shares the same places and trips, so
keep it on your own network. The map, search and route servers are run by volunteers for light
use. For a public app, use a paid provider or host your own.

## Test

```
cd server && uv run pytest && uv run ruff check .
cd app && npx tsc --noEmit
```

## Credits

Maps and place data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
Photo credits are in the app under Profile, and in `app/assets/credits.json`. Code adapted from
other projects is listed in `server/THIRD_PARTY.md`.
