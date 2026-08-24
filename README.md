<img src="docs/mockups/wide.jpg" alt="voyoger: turn travel reels into a trip plan. Three phones show the home, explore and trip screens.">

# voyoger

Share a reel or TikTok, and voyoger finds the places in it, puts them on a real map and plans
them into days you can walk.

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/review.jpg" alt="Review screen listing four places found in a video, one marked as unsure"><br><b>1. Check the places</b><br>Untick or fix anything that's wrong</td>
<td align="center" width="25%"><img src="docs/screenshots/trip.jpg" alt="Trip overview with three days on a map of Lisbon"><br><b>2. Get a trip</b><br>Nearby places share a day</td>
<td align="center" width="25%"><img src="docs/screenshots/day.jpg" alt="Day 1 with a walking route through Alfama"><br><b>3. Walk it</b><br>Real streets and walking times</td>
<td align="center" width="25%"><img src="docs/screenshots/place.jpg" alt="São Jorge Castle with its opening hours, price and address"><br><b>4. Know before you go</b><br>Hours, prices and directions</td>
</tr>
</table>

## More screens

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/welcome.jpg" alt="Welcome screen with the voyoger logo over a boat at sea"><br><b>Welcome</b></td>
<td align="center" width="25%"><img src="docs/screenshots/home.jpg" alt="Home screen with saved places"><br><b>Home</b></td>
<td align="center" width="25%"><img src="docs/screenshots/explore.jpg" alt="Explore screen with trending destinations"><br><b>Explore</b></td>
<td align="center" width="25%"><img src="docs/screenshots/saved.jpg" alt="Saved places on a map"><br><b>Saved places</b></td>
</tr>
</table>

These are screenshots of the browser version with the Lisbon example. The Android app uses the
same screens.

## Mockups

The design voyoger was built from. The full-size images are in [`design/`](design).

<table>
<tr>
<td width="50%"><img src="docs/mockups/trio.jpg" alt="Three phones with the welcome, home and explore screens"></td>
<td width="50%"><img src="docs/mockups/map.jpg" alt="Two phones with the trip overview and day 1 on a map"></td>
</tr>
<tr>
<td width="50%"><img src="docs/mockups/home.jpg" alt="A phone with the home screen in front of a cloudy sky"></td>
<td width="50%"><img src="docs/mockups/flatlay.jpg" alt="Eight phones laid out on a yellow background"></td>
</tr>
</table>

## What's inside

- `app/` is the Android app, made with Expo and React Native. It also runs in a browser.
- `server/` reads the videos and stores your places and trips, made with FastAPI and SQLite.
- `design/` has the full-size mockups, and `docs/` the images on this page.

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
Photo credits, including those in the screenshots, are in the app under Profile, and in `app/assets/credits.json`. Code adapted from
other projects is listed in `server/THIRD_PARTY.md`.
