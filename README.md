# Views Back for X

Shows the view count under every post on x.com again, after X hid it from the web interface.
It reads the numbers x.com already loads into your browser: no API, no keys, no server.

![Views Back for X: view counts shown next to the action bar under each post](docs/screenshot.png)

*The view count (bar-chart icon and number) shown again next to like and bookmark.*

## Install (5 steps)

1. Download the ZIP: from the **Releases** page, or **Code → Download ZIP** on this repo.
2. Unzip it. You get a folder that contains `manifest.json`.
3. Open `chrome://extensions` (Brave: `brave://extensions`, Edge: `edge://extensions`).
4. Turn on **Developer mode** (top-right switch).
5. Click **Load unpacked** and pick the unzipped folder (the one with `manifest.json` directly inside).

Then open x.com (reload any X tab that was already open). Works in Chrome, Brave, Edge and Arc (any Chromium browser, version 111 or newer).

## How it works

- A small script runs inside x.com's page and watches the responses x.com itself already downloads from `/i/api/graphql/...` (home timeline, profiles, post pages, search, lists, bookmarks...). It reads a **copy** of each response and never changes or blocks the original.
- It looks for posts that carry `views.count` and remembers `post id → views` in memory.
- A second script shows the bar-chart icon and `1.2K` in the action bar of each post on screen, using X's own grey so it fits light, dim and dark themes.
- If X stops sending the numbers, nothing is shown and the console gets one line: `Views Back for X: X is not sending view counts on this page`.

## Privacy

- **No requests.** The extension makes zero network requests of its own.
- **No data collected.** No analytics, no tracking, no remote code, nothing saved to disk (not even settings). The numbers live in memory until you close the tab.
- **Reads only what x.com already loads.** Access is limited to `https://x.com/*` and `https://twitter.com/*`. No `tabs`, `history`, `cookies`, `storage` or `<all_urls>` permission.
- It never follows, likes or posts anything for you. The "Follow" buttons in the popup and the welcome page are plain links that open X's own follow screen; you choose whether to click Follow there.

## Build a ZIP for GitHub Releases

```bash
./scripts/build-zip.sh
```

This creates `dist/views-back-for-x-v<version>.zip` (the version comes from `manifest.json`). Upload that file to a new GitHub Release.
No `zip` command (Windows)? In PowerShell, from the repo folder:

```powershell
Compress-Archive -Path manifest.json,src,popup,welcome,icons,LICENSE,README.md -DestinationPath views-back-for-x.zip
```

## Testing and when X changes its layout

See [docs/TESTING.md](docs/TESTING.md): a manual checklist and the list of selectors to update. All of them are constants at the top of `src/inject.js` and `src/content.js`.

## Report a bug

Open an issue on GitHub Issues. Please include your browser and version, the page type (feed, profile, post, search), and whether the console shows `Views Back for X: X is not sending view counts on this page`.

## Made by

Made by **@laki_0x**: [follow me on X](https://x.com/laki_0x).

## Disclaimer

Not affiliated with X Corp. "X" and "Twitter" are trademarks of their respective owners.

## License

[MIT](LICENSE)
