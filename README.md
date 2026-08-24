# CoX Raid Dashboard

A browser-only Chambers of Xeric analytics dashboard for RuneLite `raid-data-tracker` data.

## Version 5 — Persistence and performance

This version no longer requires the Python localhost server, Windows executable, installer, or `/api/*` endpoints. The dashboard is a static site made of `index.html` and the JavaScript modules in `js/`.

### How it works

1. Open the dashboard from an HTTPS site or localhost in a supported Chromium browser (Chrome or Edge).
2. Click **Choose RuneLite Folder**.
3. Grant read-only access to your `.runelite`, `raid-data-tracker`, or `cox` folder.
4. The browser locates `raid_tracker_data.log`, parses it locally, and renders the dashboard.
5. The selected directory handle and parsed raid cache are stored locally in IndexedDB.
6. **Refresh now** checks the log fingerprint before parsing. Unchanged logs reuse the cache, while clean append-only changes parse only the newly appended bytes.

Raid-log contents are not uploaded by the dashboard. Folder access is user-initiated and read-only.

## Repository layout

```text
index.html
js/
  filesystem.js
  persistence.js
  raid-parser.js
tests/
  fixtures/raid_tracker_sample.log
  test_filesystem.js
  test_persistence.js
  test_raid_parser.js
.github/workflows/ci.yml
```

## Local testing

The File System Access API requires a secure context. Serve the repository on localhost rather than opening `index.html` directly from `file://`. For example, if Python is already installed for development:

```text
python -m http.server 8000
```

Then open `http://localhost:8000/` in Chrome or Edge. Python is only being used here as a convenient static development server; it is not part of the dashboard runtime.

## Tests

```text
node tests/test_raid_parser.js
node tests/test_filesystem.js
node tests/test_persistence.js
```

GitHub Actions runs the browser parser, filesystem, and persistence tests and verifies that the runtime contains no `/api/*` or `fetch()` dependency.

## Current limitation

The old desktop application's RuneLite Boss Kills screenshot matching has not yet been ported to the browser filesystem layer. Raid parsing, dashboard statistics, filtering, sorting, CSV export, PBs, dry streaks, loot analysis, and refresh all operate browser-side.

## Persistence behavior

- The selected RuneLite directory handle is remembered in IndexedDB where the browser permits it.
- Parsed raids are cached locally; raid data is still never uploaded by the dashboard.
- If the file size and modified timestamp are unchanged, refresh performs no parsing.
- If the log has only grown and the prior file ended on a complete line, only appended bytes are parsed and merged.
- If the log shrinks, is replaced, or cannot be safely treated as append-only, the dashboard performs a full parse.
- Cached dashboard data can be shown even when the browser requires the user to renew folder permission.
- Choosing a different RuneLite folder clears the previous folder handle and raid cache.

## Next milestone

- GitHub Pages deployment and public-release documentation.
