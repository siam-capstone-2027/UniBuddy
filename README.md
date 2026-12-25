# UniBuddy — Phase 1 static preview

**Not production-ready.** This is a local, static preview with a searchable AIUB course catalogue. Accounts, sessions, live resources, uploads, reporting, moderation and downloads are **not connected**. Do not enter personal information or deploy this as a real service. The included prototype backend has known security and tenant-isolation flaws; do not run its SQL or point it at real users/files.

## Run

From this directory, run `python3 -m http.server 8765`, then visit `http://localhost:8765/`. No build step or environment variables are required for this static preview. The original unused `assets/config.js` has empty Supabase configuration fields; filling them in does not connect or secure this preview. Never put service-role keys or secrets in browser code.

## Verification and source

See `IMPLEMENTATION_REPORT.md` for the complete inventory, changed files, checks, assumptions, and outstanding work. `reference/original-preview.zip` preserves the supplied project, including prototype screens and unsafe SQL, solely for comparison; it must not be deployed. The legacy scripts and backend files retained elsewhere in this archive are also unreviewed and are not loaded by the new pages.

Optional browser checks: install Playwright and Chromium in your own test environment, start the server above, and run `CHROMIUM_PATH=/path/to/chromium node tests/browser-check.cjs`. The test is not a security or accessibility audit.
