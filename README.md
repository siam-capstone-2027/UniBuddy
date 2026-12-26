# UniBuddy — partial update / preview

**Not production-ready and not connected to a live backend.** This artifact preserves Build 29's static catalogue, uses the supplied redesign-preview hero, and adds a static academic hierarchy plus a separate Supabase integration prototype. Accounts, live AI, uploads, downloads, moderation and verification review are not operational. Do not submit personal information or deploy for real users.

## Preview locally
From this folder run `python3 -m http.server 8765`, then open `http://localhost:8765/`. JavaScript is required. The static AIUB catalogue and university listing are sample data, not tenant-private records or proof of official status.

## Backend
See `backend/README.md` for the precise public configuration fields, migration/seed steps, trusted membership provisioning and blocking security checks. `assets/supabase-api.js` is a prototype adapter, not loaded by the pages. Filling configuration does not connect the UI. The original unsafe SQL and duplicate/unreviewed generated images have been removed; the input archives supplied by the owner remain the source for recovering the original files.

## Verification and changes
Read `IMPLEMENTATION_REPORT.md` for scope, actual checks and remaining work; `CHANGES.md` lists files changed from the separately supplied Build 29. Tests can be repeated with Playwright and Chromium using `CHROMIUM_PATH=/path/to/chromium node tests/browser-check.cjs` after starting the server; `node tests/api-check.cjs` tests only a mocked adapter contract.
