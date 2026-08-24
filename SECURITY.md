# Security

## Browser data boundary

The dashboard is a static browser application. It requests read-only access to a user-selected RuneLite directory and processes `raid_tracker_data.log` locally. The browser-enforced File System Access permission is the security boundary.

The application should not upload raid-log contents, expose a backend API, or request write access to RuneLite files.

## Content Security Policy

The production page applies a restrictive CSP that permits scripts and styles only from the same GitHub Pages origin and sets `connect-src 'none'`. Images are limited to same-origin assets plus `blob:`/`data:` URLs needed for local screenshot previews. Frames, objects, media, workers, form submissions, and base-URL changes are blocked.

The production runtime contains no analytics, third-party scripts, or external HTTP(S) asset requests. CI checks these assumptions on every pull request and push to `main`.

Because GitHub Pages does not provide repository-defined custom HTTP response headers, the CSP is delivered through the HTML meta policy.

## Reporting

Please report security issues privately to the repository owner rather than opening a public issue containing sensitive data.
