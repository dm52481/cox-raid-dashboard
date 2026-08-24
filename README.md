# CoX Raid Dashboard

A browser-only Chambers of Xeric analytics dashboard for RuneLite `raid-data-tracker` data.

## Browser-only milestone

This version no longer requires the Python localhost server, Windows executable, installer, or `/api/*` endpoints. The dashboard is a static site made of `index.html` and the JavaScript modules in `js/`.

### How it works

1. Open the dashboard from an HTTPS site or localhost in a supported Chromium browser (Chrome or Edge).
2. Click **Choose RuneLite Folder**.
3. Grant read-only access to your `.runelite`, `raid-data-tracker`, or `cox` folder.
4. The browser locates `raid_tracker_data.log`, parses it locally, and renders the dashboard.
5. **Refresh now** re-reads the currently selected log.

Raid-log contents are not uploaded by the dashboard. Folder access is user-initiated and read-only.

## Repository layout

```text
index.html
js/
  filesystem.js
  raid-parser.js
tests/
  fixtures/raid_tracker_sample.log
  test_filesystem.js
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
```

GitHub Actions runs the same browser-module tests and verifies that the runtime contains no `/api/*` or `fetch()` dependency.

## Current limitation

The old desktop application's RuneLite Boss Kills screenshot matching has not yet been ported to the browser filesystem layer. Raid parsing, dashboard statistics, filtering, sorting, CSV export, PBs, dry streaks, loot analysis, and refresh all operate browser-side.

## Next milestones

- Persistence/performance with IndexedDB.
- GitHub Pages deployment and public-release documentation.
