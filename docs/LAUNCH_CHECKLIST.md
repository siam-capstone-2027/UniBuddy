# UniBuddy launch checklist

Do not treat this list as completed merely because local code checks pass.

## Before backend setup
- [ ] Review the fresh-project schema, grants, every RLS policy, RPC and Storage policy with a Supabase/Postgres security reviewer.
- [ ] Run the migration and seeds on a disposable Supabase stack; correct any SQL/runtime issues there first.
- [ ] Verify migration repeatability, rollback/backup, schema reload, and that existing Supabase extensions/schema names match.
- [ ] Create test tenants and test accounts for anonymous, pending, active student, faculty, alumni, moderator and administrator cases.
- [ ] Test all cross-tenant, guessed-ID, direct REST and Storage paths with live JWTs; document evidence and negative tests.
- [ ] Provision membership approvals through a trusted server/admin process, never browser metadata.

## Before accounts/community/messaging
- [ ] Configure Auth confirmation, secure redirect URLs, abuse/rate limits, MFA for trusted staff and account recovery.
- [ ] Verify session expiry/refresh and sign-out behavior in supported browsers.
- [ ] Test same-university access, suspended users, private profile data, deleted accounts and data-retention rules.
- [ ] Add moderation review, reporting, appeals, audit trail, escalation, spam/rate limiting and incident response.
- [ ] Decide if direct-message content needs encryption, retention limits, export/deletion tools and legal terms. Add attachments/realtime only after tenant checks are reviewed.

## Before files
- [ ] Add quarantine and malware/content scanning before any distribution.
- [ ] Add file-type sniffing, decompression limits, abuse/rate/quotas, metadata validation, signed-link expiry and takedown controls.
- [ ] Review copyright permissions and the link-only policy, especially books and instructor materials.
- [ ] Confirm no pending/rejected/withdrawn/takedown object can be served through any API or signed URL.
- [ ] Test maximum size, all accepted MIME types, upload batch limits, retries and orphan cleanup.

## Before AI or earnings
- [ ] Add a server-side model gateway, tenant-aware retrieval, grounded citations, consent/privacy/retention policies, safety evaluations, human escalation, monitoring and budget limits. Compare models using a documented evaluation set; do not promise parity with ChatGPT or Claude without evidence.
- [ ] Review payments, payouts, tax, consumer protection, KYC, fraud, refunds/disputes, accounting and local Bangladesh legal requirements with qualified providers/advisers.
- [ ] Keep both product areas disabled until their services, policies and audit controls are operational.

## Before public launch
- [ ] Verify every university, faculty, department, program, curriculum, logo and image right with current official sources and maintain evidence/last-checked dates.
- [ ] Set the final HTTPS `SITE_URL`, attach the domain, configure DNS/TLS and allowed Auth redirects, run `npm run build`, and verify canonical URLs/clean routes/robots/sitemap on the deployed host.
- [ ] Complete Google Search Console domain verification and submit the deployed sitemap; confirm no account/admin routes are indexed.
- [ ] Review accessibility, keyboard operation, screen readers, contrast, responsive behavior and supported browsers with real users.
- [ ] Tighten and enforce a tested Content Security Policy after removing inline scripts/styles and listing exact service origins; keep deployment security headers, dependency scanning, secrets handling, logs/alerts, backups/restore drills, disaster recovery and a named on-call owner.
- [ ] Run a final end-to-end test on staging with realistic but synthetic data and get sign-off from product, security and university stakeholders.
