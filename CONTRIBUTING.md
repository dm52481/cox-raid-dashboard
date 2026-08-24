# Contributing

This project is now browser-only. Keep runtime code static and client-side: `index.html` plus modules under `js/`.

Before submitting changes, run:

```text
node tests/test_raid_parser.js
node tests/test_filesystem.js
node --check js/raid-parser.js
node --check js/filesystem.js
```

Do not add network upload of RuneLite raid data without an explicit design/privacy review. Folder access should remain user-initiated and read-only.
