# UniBuddy implementation status

Updated from the supplied `UniBuddy_GitHub_Repo_Latest.zip` source.

## Included

- Existing 50 routes kept under `public/` so static route paths stay stable.
- Active assets and local source data grouped under `public/assets/` and `public/data/`; legacy frontend scripts/prototypes moved into `archive/`.
- Shared design refinement for colors, spacing, focus treatment, arrow icon consistency and native-like in-flow dropdown expansion.
- Host-aware canonical/social metadata and auth redirect origins; a required-`SITE_URL` build emits a small public sitemap/robots file, clean-URL host rules, and baseline security headers.
- Community/messages can explicitly switch among a user's active university memberships in the current tab; backend row-level authorization remains the actual access boundary.
- Supabase browser adapter scaffold and page integration for account/membership access requests, tenant-scoped community posts/comments/reactions and direct text conversations.
- Fresh-project tenant-aware schema, RLS policies, private Storage bucket and guarded RPCs, plus deterministic catalogue seed generator. All supplied directory/catalogue data remains unverified.
- Honest preview notices and disabled flows for incomplete payments, video, admin/moderation, AI and uploads.
- Local route, hierarchy, adapter-mock and static database checks.

## Local verification completed

`npm test` passes locally: mocked API contract (including selecting active memberships and rejecting a non-member university), static schema guardrails, local asset references for 51 HTML routes, host-aware canonical/robots/auth-origin checks, 408 browser route/theme/viewport loads (light/dark at 320/390/768/1440px), menu/theme/select interactions, no mobile overflow or missing images, and hierarchy navigation. The university context selector was also exercised using synthetic memberships/mocked API responses. Desktop/mobile homepage and desktop selector were visually reviewed; the selector flow was tested at phone width and a mobile floating-action overlap was removed.

These are local preview checks only. The schema guardrail test is static, and the mocked API test does not execute SQL or connect to a live Supabase instance.

## Not connected or not verified

No Supabase URL/key, live Postgres instance, test accounts, trusted university reviewer, file scanner, moderation console, AI provider, payment provider, or production deployment was supplied. Consequently, no live database migration, RLS policy, Auth, Storage, cross-tenant isolation, real AI, monetization, or production security claim can be made. The community/messaging client path is scaffolded but requires the above service setup and independent testing. Messages refresh manually and have no attachments/realtime. The upload page stays preview-only. The client-side university selector only chooses a context; it cannot grant access and must never be treated as a security boundary.

## Launch gates

See `backend/README.md` for service configuration and `docs/LAUNCH_CHECKLIST.md` for the sequence of reviews and tests required before handling real users or files.
