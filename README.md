# UniBuddy

A reorganized web preview and Supabase foundation for a university community platform. This repository is **not a live production service**: no project credentials, verified university membership reviewers, file scanning, AI provider, payment provider, or deployed database were supplied. Keep all public configuration empty until the backend has been reviewed and configured. Do not enter real personal information in the preview.

## Latest handoff — migration review readiness

The security foundation remains an unverified preview and launch is **NO-GO**. Local `npm test` checks are static, mocked and preview-browser checks only. This handoff adds a preliminary source-level migration review and readiness checklist; it is not independent human sign-off or SQL execution. All 35 live evidence cases remain **NOT TESTED**. The user-reported commit `fae9f08` could not be independently checked because the archive has no Git metadata. No application or backend behavior changed. See [`PRODUCTION_STATUS.md`](PRODUCTION_STATUS.md), [`PRODUCTION_STATUS.pdf`](PRODUCTION_STATUS.pdf), [`docs/INDEPENDENT_MIGRATION_REVIEW_READINESS.md`](docs/INDEPENDENT_MIGRATION_REVIEW_READINESS.md), [`docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md`](docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md), [`docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv`](docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv), and [`docs/LOCAL_TEST_EVIDENCE.txt`](docs/LOCAL_TEST_EVIDENCE.txt).

## Security-first update

See [`PRODUCTION_STATUS.md`](PRODUCTION_STATUS.md) for the mandatory detailed status, evidence and blockers. The additional account/isolation migration has not been executed or security reviewed. Configuring a URL and public key alone does not activate the client: `enableExperimentalBackend` defaults to `false`. Do not turn it on outside a disposable, reviewed staging project. Account deletion is not implemented.

## Latest changes

See [`docs/UPDATE_2026-12-26.md`](docs/UPDATE_2026-12-26.md) for the home directory, dropdown fixes, checks, and remaining launch blockers.

## Run locally

Requirements: Python 3 and Node.js 20+ (the tested workspace used Node 24), plus Playwright and Chromium for browser tests.

```sh
npm run dev
```

Open `http://localhost:8765`. To run checks, keep the server open in one terminal and run `npm test` in another. Set `CHROMIUM_PATH` if Chromium is installed elsewhere. Tests use local pages and mocked API calls only; they do not validate a live Supabase project, real user accounts, RLS, storage, AI, or payments.

## Custom domain deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Set `SITE_URL` to the final HTTPS origin and run `npm run build` before deploying `public/`. This generates the domain-specific sitemap/robots files and host route/header configuration. Page canonical metadata follows the serving host at runtime, but changing a domain still requires a new static build/deploy and manual Search Console verification/submission.

## Project layout

- `public/` — the website and its 50 route pages; static content is served from this folder.
- `public/assets/` — shared CSS, scripts, brand and illustration assets.
- `public/data/` — supplied static catalogue and university data.
- `backend/supabase/migrations/` — canonical fresh-project schema, RLS policies, private storage bucket, and RPCs.
- `backend/supabase/seed.sql` — sample university directory entries, all unverified.
- `backend/supabase/seed_aiub_catalogue.sql` — generated AIUB hierarchy/course seed; all records remain unverified.
- `tools/generate-aiub-seed.cjs` — reproducibly regenerates the AIUB seed from the supplied static source files.
- `tests/` — local API contract, browser route, and hierarchy checks.
- `docs/` — implementation notes, launch checklist, and asset inventory.
- `archive/` — preserved legacy scripts and unreviewed prototypes. Do not load archived scripts in the active site or apply archived SQL.

## What's wired vs. preview-only

- **Static website, responsive layouts, shared navigation, theme, catalogue browsing, course search/pagination, hierarchy navigation, and in-flow select menus:** local preview functionality.
- **Account, membership request, university directory, university-scoped community feed, and direct messages:** client integration scaffold is present. The browser adapter requires an explicit experimental flag as well as public Supabase URL/key and an active membership. The follow-on hardening migration deliberately revokes community and messaging access; do not enable it for real users. Community and messages support explicit switching among active university memberships in the current tab. No live service was provided or tested. Messages require manual refresh; real-time delivery and message attachments are not implemented.
- **Course resources:** private-storage schema/API foundation exists. Files remain pending/private; there is no scanning, approval console, or public download flow. The upload page remains a preview, so it does not collect files.
- **AI:** local helper is a deterministic demo, not a generative model. No ChatGPT/Claude-level capability, private-data retrieval, or model integration is claimed.
- **Payments/earnings, ads, subscription payouts, video/live rooms, notifications, event publishing, moderation and production admin actions:** disabled or preview-only. They require product/legal/security decisions and their respective trusted providers/workflows.

## Backend safety

Read [`backend/README.md`](backend/README.md) before using Supabase. The migration is for a new disposable project and needs independent SQL/RLS review and live tenant-isolation tests. Never place a service-role/secret key, database password, or connection string in browser code or Git. Do not run `backend/legacy/unreviewed/` SQL.

## Asset placement and license status

See [`docs/ASSET_MANIFEST.md`](docs/ASSET_MANIFEST.md) and [`docs/ASSET_LIST.pdf`](docs/ASSET_LIST.pdf). The current-vs-target functionality is mapped in [`docs/FEATURE_MAP.md`](docs/FEATURE_MAP.md), and AI provider/retrieval/evaluation steps are in [`docs/AI_ROADMAP.md`](docs/AI_ROADMAP.md). Artwork was supplied with the source archive; creator and redistribution/license permissions were not documented, so verify those rights before public launch.
