# CoX Raid Dashboard

A browser-only Chambers of Xeric analytics dashboard for RuneLite `raid-data-tracker` data.

## Version 6 — GitHub Pages release/deployment

This version is ready to deploy directly to GitHub Pages. It remains a browser-only static site with no Python server, Windows executable, installer, backend API, or hosted raid-data storage. The GitHub Actions workflow validates the application and deploys only the production site files to GitHub Pages after successful pushes to `main`.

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
.nojekyll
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

GitHub Actions runs the browser parser, filesystem, and persistence tests, verifies that the runtime contains no `/api/*` or `fetch()` dependency, stages only `index.html` plus the three JavaScript runtime modules, and deploys that artifact to GitHub Pages after successful non-PR runs.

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

## GitHub Pages deployment

The repository includes a Pages-ready workflow at `.github/workflows/ci.yml`. On pushes to `main`, it:

1. Runs all browser-side tests and syntax checks.
2. Creates a minimal `_site` artifact containing only the production dashboard files.
3. Configures GitHub Pages.
4. Uploads the site artifact.
5. Deploys it to the `github-pages` environment.

### One-time GitHub setup

After pushing this version to GitHub, open **Repository Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The next successful push to `main` (or a manual run of the workflow) will publish the site.

For a normal project repository, GitHub.com serves the site at `https://<username>.github.io/<repository>/`. All runtime asset paths are relative, so the dashboard works from a repository subpath without hard-coding the repository name.

### Optional custom domain

A custom domain is not required. If you add one later, configure it under **Settings → Pages → Custom domain** and configure the corresponding DNS records with your DNS provider. Do not rely on adding only a `CNAME` file to configure the domain in GitHub.
