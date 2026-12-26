# UniBuddy backend foundation

The canonical Supabase setup is under `backend/supabase/`. It is a **schema and client foundation, not a deployed or production-verified service**. No live Supabase project or credentials were supplied. The browser config stays empty by default; the site does not send user data while it is unconfigured.

## Important hardening update

The follow-on `202612260002_account_isolation.sql` adds proposed confirmed-email/domain eligibility, verified hierarchy checks, private profile defaults, and a minimal audit trail. It has not been executed. It requires verification of participating email domains and academic hierarchy by trusted operators, which are not supplied. `tests/tenant_isolation.sql` is an unexecuted disposable-database test proposal, not evidence of isolation. Client activation also requires the explicit experimental flag, which must remain false for production. See `../PRODUCTION_STATUS.md`.

## Layout

- `supabase/config.toml` — local Supabase CLI configuration and seed list.
- `supabase/migrations/202612260001_unibuddy_core.sql` — tenant-scoped tables, RLS policies, private storage bucket, membership-gated directory and trusted conversation RPC.
- `supabase/seed.sql` — 14 directory records, all `unverified`.
- `supabase/seed_aiub_catalogue.sql` — supplied AIUB hierarchy and course catalogue; every imported row is `unverified`, with original source state/notes retained separately.
- `../tools/generate-aiub-seed.cjs` — regenerates the catalogue seed from `public/data/catalogue.js` and `public/data/eee-curriculum.js`.
- `legacy/unreviewed/` — archived prototypes. **Do not apply these files.**

## Safe setup checklist

1. Use a fresh disposable Supabase project/local stack. Do not apply this foundation to an existing production database without backup and a migration review.
2. Independently review the SQL, function grants, RLS policies, storage rules, and the verified-directory view. Apply the migration only to the disposable project.
3. Apply both seed files. The university directory and catalogue are not evidence that a university or curriculum is official; all rows remain unverified until a trusted reviewer validates them.
4. Configure Auth email confirmation, redirect allow-list, rate limits, abuse controls, backups, and required MFA for trusted admins.
5. Add only the Supabase project URL and public anon/publishable key to `public/assets/config.js`. Never put service-role/secret keys, passwords, or database connection strings in client code.
6. Keep `enableExperimentalBackend` false until the remaining foundation is independently reviewed and the disposable tests pass. Create a trusted server-side membership approval process. Signup claims and user-editable metadata do not grant university access, faculty/admin role, or verified-catalogue state. The UI has no membership approval console.
7. Test with at least two disposable university tenants and multiple test accounts. Verify anonymous, pending, suspended, non-member and cross-university users cannot read each other's catalogue, files, posts, conversations, messages, reports or profiles. Test guessed IDs, role escalation, direct Storage requests, and signed URLs.
8. Before real uploads, add a malware/content scanning quarantine, audit trail, takedown workflow, rights review, file moderation, quotas/rate limits, retention rules and incident response. The current UI intentionally leaves uploads disabled; the private pending-file foundation has not been live tested.
9. Add a reviewed human moderation/admin interface before enabling public posting. Configure realtime only after RLS and tenant boundaries are independently tested.
10. Add AI only through a server-side model gateway with tenant-aware retrieval, source citations, consent and retention controls, content-safety policy, rate limits, evals, monitoring and budget caps. Do not expose provider keys in the browser or claim equivalence to ChatGPT/Claude without measured evaluations.
11. Earnings/payments require a supported payment provider, Bangladesh legal/tax review, payout KYC, refund/dispute handling, fraud controls and auditable accounting. The current earning flows are disabled.

## Current model and explicit limitations

- Every tenant-owned record includes a university identifier and RLS helper functions consult trusted active membership rows.
- Membership requests are self-submitted as pending; users cannot create/approve their own membership or elevate roles.
- Conversation creation uses a server-side RPC that validates every participant's active membership in the same university.
- Private objects live in the non-public `ub-private` bucket; storage reads require an approved resource or the owner's pending resource. Approval/review and scanning are not implemented.
- The original core defines scoped tables/policies for posts, messages and other features, but the hardening migration revokes client access and disables the conversation RPC and storage policies. Do not re-enable until separately reviewed and tested. No complete moderation/admin or production service exists.
- Client and static checks are not substitutes for live Postgres/RLS/Storage testing. No claim of “error-free production readiness” is made.
