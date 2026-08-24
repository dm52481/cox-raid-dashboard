# Security

## Browser data boundary

The dashboard is a static browser application. It requests read-only access to a user-selected RuneLite directory and processes `raid_tracker_data.log` locally. The browser-enforced File System Access permission is the security boundary.

The application should not upload raid-log contents, expose a backend API, or request write access to RuneLite files.

## Reporting

Please report security issues privately to the repository owner rather than opening a public issue containing sensitive data.
