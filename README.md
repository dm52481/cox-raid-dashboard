## v50 — Purple History Height Fit

- On desktop, Purple History now stretches from the bottom of the dry-streak cards to the bottom edge of the Purple Luck/Distribution card.
- If Purple History contains more rows than fit in that space, the table scrolls inside the card instead of increasing the Purple Tracking section height.
- Narrow layouts retain the existing full-width Purple History placement below the tracking cards.

# CoX Raid Dashboard

> v51 adds Room / Level PBs to Personal Bests, including Upper/Middle/Lower and encounter-specific times. The PBs inherit the Stats mode/period and have local Any/1/2/3/4/5 team-size tiles.

## v49 — Purple History Layout

Dashboard updates in v49:

- Replaced Purple History loot-name text with the corresponding OSRS Wiki item icon; the item name remains available as the image tooltip/accessible title.
- On wide layouts, Purple History now sits beneath the two dry-streak cards and beside the taller Purple Luck/distribution panel.
- When the available width is too small for that arrangement, Purple History automatically moves below the Purple Tracking cards.

## v48 — Performance Cleanup

Dashboard updates in v48:

- Removed the redundant Rolling Performance table.
- Purple Tracking panels now size to their own content, keeping the dry-streak cards compact instead of stretching to match Purple Luck.

A browser-only Chambers of Xeric analytics dashboard for RuneLite `raid-data-tracker` data and local RuneLite Boss Kills screenshots.

## v47 — Purple Tracking Layout Update

This version remains a static GitHub Pages site: no Python server, Windows executable, installer, backend API, or hosted raid/screenshot storage is required.

Dashboard updates in v47:

- Purple distribution is now integrated into the **Purple luck** panel.
- Purple Tracking includes a compact legend clarifying CoX uniques and the expected rate of one purple per 860,000 points.
- Team-size performance includes an **Any size** aggregate row before the individual team sizes.

### Recommended folder

Select your main `.runelite` folder. The dashboard then automatically locates:

```text
.runelite/
├── raid-data-tracker/
│   └── cox/
│       └── raid_tracker_data.log
└── screenshots/
    └── <RuneLite account>/
        └── Boss Kills/
            └── screenshots...
```

The raid-log locator also supports the older `raid-data tracker` folder spelling and has a bounded recursive fallback for `raid_tracker_data.log`.

You may still select `raid-data-tracker` or `cox` directly. Raid analytics will work, but screenshots cannot be accessed because browser security does not allow the dashboard to move upward into sibling directories. The UI reports this gracefully and recommends selecting `.runelite`.

## Screenshot behavior

- Boss Kills folders are discovered below `.runelite/screenshots/<account>/Boss Kills`.
- Image metadata is indexed locally; image bytes are not copied into IndexedDB.
- Matching ports the desktop dashboard's scoring model: KC is the strongest signal, followed by date, explicit CoX filename text, timestamp proximity, and inferred RuneLite account.
- Only screenshots associated with personal purple drops are attached to the purple-history table.
- Matched drops show a small local thumbnail and a **View** button that opens the full screenshot in the existing modal viewer.
- Screenshot files are opened through temporary browser object URLs and are never uploaded.

## Persistence and performance

IndexedDB stores:

- the user-approved RuneLite directory handle;
- parsed raid records and raid-log fingerprint metadata;
- lightweight screenshot index metadata; and
- raid-to-screenshot associations.

On refresh:

- an unchanged raid log reuses cached `Raid[]` with no parsing;
- append-only raid-log changes parse only new bytes when safe;
- existing screenshot metadata is reused when file size and modified time are unchanged;
- only new or changed screenshot files have their filename metadata re-indexed;
- screenshot matching is recalculated against the lightweight local index.

Choosing a different RuneLite folder clears both raid and screenshot caches.

## Security hardening

The GitHub Pages build uses a restrictive Content Security Policy (CSP). Runtime scripts and styles may load only from the site itself, network connections are disabled with `connect-src 'none'`, embedded frames/objects/media are blocked, and local RuneLite screenshots are displayed only through browser-generated `blob:` URLs.

The dashboard includes no analytics or third-party scripts. The only allowed third-party runtime assets are item images from `https://oldschool.runescape.wiki`; the CSP permits that host for images only. Scripts, styles, API calls, XHR/fetch, WebSockets, frames, and other external connections remain blocked.

GitHub Pages cannot set arbitrary response headers for this repository, so the CSP is delivered using an HTML `<meta http-equiv="Content-Security-Policy">` policy. CI verifies that the OSRS Wiki image origin is the only external HTTP(S) runtime origin and that browser networking APIs remain absent.

## Privacy

All folder access is user-initiated and read-only. Raid-log contents and screenshots remain on the user's device. GitHub Pages serves only the dashboard's HTML and JavaScript; the site does not upload RuneLite data or screenshot files.

## Repository layout

```text
index.html
css/
  dashboard.css
js/
  dashboard.js
  filesystem.js
  persistence.js
  raid-parser.js
  screenshots.js
tests/
  fixtures/raid_tracker_sample.txt
  test_filesystem.js
  test_persistence.js
  test_raid_parser.js
  test_screenshots.js
.github/workflows/ci.yml
.nojekyll
```

## Local testing

The File System Access API requires a secure context. Serve the repository on localhost rather than opening `index.html` from `file://`:

```text
python -m http.server 8000
```

Then open `http://localhost:8000/` in Chrome or Edge. Python here is only a convenient static development server and is not part of the application runtime.

## Tests

```text
node tests/test_raid_parser.js
node tests/test_filesystem.js
node tests/test_persistence.js
node tests/test_screenshots.js
```

The sanitized parser fixture intentionally uses `.txt` so the repository's `*.log` ignore rule cannot accidentally remove it from GitHub Actions checkouts.

## GitHub Pages deployment

`.github/workflows/ci.yml` validates the parser, filesystem adapter, persistence helpers, screenshot index/matcher, and JavaScript syntax. Successful pushes to `main` stage only the production site files and deploy them to GitHub Pages.

For initial setup, set **Repository Settings → Pages → Build and deployment → Source** to **GitHub Actions**.


### v46 security adjustment

v46 restores OSRS Wiki item icons while retaining the v45 CSP hardening. Only `https://oldschool.runescape.wiki` is added to `img-src`; `connect-src` remains `none`, and third-party scripts/styles are still prohibited.


## v52
- Compacts Room / Level PBs into one row-based table with no icons.
- Forces a one-time raid cache rebuild so room/level PBs are calculated from every cached raid, not only newly appended raids.
- Room PB selection uses the minimum valid positive time in the active Stats mode/period and selected team size.

### v53 layout update
- Personal Best summary cards and Room / Level PBs now sit side-by-side on wide screens.
- Team-size Performance moved to a full-width card directly below Personal Bests.
- The PB sections stack vertically on narrower screens.
