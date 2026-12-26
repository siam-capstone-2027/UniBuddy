# UniBuddy secure-foundation live verification preparation

**Prepared:** 26 December 2026 (Asia/Dhaka)  
**Phase:** Independent migration review and disposable Supabase verification readiness  
**Status:** Preparation only. No live project, credentials, migrations, or security assertions were supplied; all execution rows remain **NOT TESTED**.  
**Base reference:** User reported pushed commit `fae9f08`. The locally available archive has no `.git` metadata, so this handoff cannot independently confirm that commit or whether the archive exactly matches it.

## 1. Preliminary review gate (not an independent sign-off)

The preliminary source-level review is in [`INDEPENDENT_MIGRATION_REVIEW_READINESS.md`](INDEPENDENT_MIGRATION_REVIEW_READINESS.md). It is not a human DBA/security approval and does not validate SQL execution. The supplied archive has no Git metadata, and this local environment has no PostgreSQL, Supabase CLI, Docker, or project credentials. A limited SQLGlot smoke parse encountered unsupported PostgreSQL/Supabase constructs; it is not a syntax pass. Keep the live matrix unchanged at 35 `NOT TESTED` outcomes.

Before any disposable run, obtain a verifiable checkout of `fae9f08`, reconcile the archive, hash the exact source and migrations, have an independent PostgreSQL/Supabase reviewer disposition the listed findings, and approve the exact migration hashes. Resolve the tenant-scoped profile requirement and report-target binding or record an explicit approved/tested design exception. Apply only the reviewed migration sequence to a fresh disposable project with synthetic data.

## 2. Purpose and hard safety boundary

Prepare a reproducible, evidence-oriented plan for verifying account protections and tenant isolation **in a disposable Supabase environment using synthetic users and records only**. This is not a production test authorization, a migration approval, or proof that any control works. Do not point these checks at production, a real university, or real user data.

The public backend gate must remain `false`, and the public Supabase URL/key fields must remain empty in the preview. Never place a service-role key, database password, access/refresh token, email address, or private user data in the browser, repository, CSV evidence matrix, screenshots, terminal transcript, or issue tracker. Use a secrets manager for credentials; evidence should identify only the disposable project reference and synthetic fixture IDs.

**Execution rule:** do not apply either migration until an independent reviewer has examined the canonical SQL, grants, RLS, function ownership/search paths, trigger behavior, storage policies, seed data and teardown procedure. The legacy SQL under `backend/legacy/unreviewed/` is out of scope and must not be applied.

## 3. Current known state and test prerequisites

The available preview includes:

- `backend/supabase/migrations/202612260001_unibuddy_core.sql` and `202612260002_account_isolation.sql` as source proposals; neither is verified live here.
- `backend/supabase/tests/tenant_isolation.sql` as an unexecuted rollback-test proposal; it is not an HTTP/Storage/identity test suite.
- Empty public Supabase configuration and `enableExperimentalBackend: false`.
- Account, reset and pending membership-request UI; the hierarchy and reviewer workflow are not operational.
- No account deletion service, enforced admin MFA, verified operational rate limits, live abuse monitoring or complete privacy lifecycle.
- A global profile table without `university_id`; this is an unresolved exception to the requested tenant-row model.
- Non-foundation community, messaging, events, reports and resource operations proposed to be frozen for ordinary clients. AI, private search and citations are not live features.

Before live execution, the owner/security reviewer must fill and sign the preflight section in the evidence matrix. Missing prerequisites are blockers, not assumptions to mark PASS.

## 4. Disposable environment setup and evidence capture

1. **Confirm source.** Check out the intended repository revision and record the full commit SHA. Compare the checked-out tree to the delivered archive; stop if they differ. The user-reported short SHA `fae9f08` is not locally attested by this archive.
2. **Create isolation.** Provision a new, disposable Supabase project or local isolated Supabase stack. Give it a clear `unibuddy-foundation-qa-*` label. Confirm project ref, region, database/Postgres version, Auth settings, bucket list, API URL and retention/teardown owner. Do not reuse any production project, account, bucket or keys.
3. **Review before apply.** Have a second reviewer inspect both canonical migrations and record approval, commit SHA, migration checksums, schema inventory, policy inventory, roles, grants, RLS state, function security/search paths and Storage policy names. Reconcile any legacy policy that may combine permissively with the new policies.
4. **Create synthetic fixtures.** Use two fictional universities (Tenant A and Tenant B), test-only domains and synthetic identities: confirmed A student, confirmed B student, unconfirmed user, wrong-domain user, pending member, suspended member, revoked-domain member, verified faculty reviewer, teacher applicant, alumni applicant, and MFA-enabled/disabled admin personas. Use a local test-mail capture service or controlled test inbox. Never use real student or staff identities. Test domains must be controlled by the project owner and clearly marked as fixtures.
5. **Use least privilege for test actions.** Use an owner-controlled setup path only to create fixtures and clean up the disposable environment. Perform authorization assertions as the exact synthetic `anon` or authenticated user roles being tested. Never use an owner/service-role token to claim RLS passed; do not expose it to the browser or save it in evidence.
6. **Apply only reviewed migrations.** Record each migration filename, SHA-256, execution time, database version, exit state and review reference. If migration execution fails, stop, capture sanitized evidence, reset the disposable project only under the approved teardown plan, and review the failure before any rerun.
7. **Run the matrix.** Copy `docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv` for each run. Record every planned case, including disabled/not-implemented paths, as PASS, FAIL or NOT TESTED. Never silently omit a failing or blocked case. For reads, a filtered empty response can be an acceptable denial only when a separate authorized control proves the synthetic target row exists; for writes, verify the row was not created or changed.
8. **Preserve safe evidence.** Store redacted logs and screenshots in a restricted QA folder, not a public project path. Record evidence URI, SHA-256 digest, correlation/request ID, timestamp, test actor/tenant, operation, observed status/row count, expected result, outcome, reviewer, and rerun/fix reference. Remove Authorization/Cookie headers, tokens, passwords, raw emails, real names and message contents. Retain only synthetic IDs and non-sensitive excerpts.
9. **Teardown and review.** Confirm no browser config points to the QA project, revoke/delete temporary credentials, remove synthetic objects/data, destroy the disposable project under the approved retention rule, and preserve only approved redacted evidence. A separate security owner signs the result and unresolved findings.

## 5. Planned test sequence

### A. Account and identity

- Confirmed versus unconfirmed test email; confirmation, recovery, email-change and redirect allowlist behavior using captured test mail.
- Password sign-in, wrong-password behavior, reset request, valid/expired/reused reset links, session refresh, sign-out and revoked/expired token behavior.
- Generic recovery responses that do not reveal whether an account exists; verify server-side rate limiting under an owner-approved low-volume test threshold.
- Membership request payload and server validation for account type, university, faculty, department, degree program, admission/joining year and passing/probable passing year. Reject forged IDs, wrong-tenant hierarchy and invalid year ranges.
- Student cannot create/update an active membership, promote self to teacher/admin, approve a request, grant authority, or call reviewer/admin functions through UI, REST/RPC, or direct table operations.
- Teacher/faculty approval requires an authorized department/authority reviewer. Alumni verification includes both eligible university-email and no-university-email paths; the latter must use a documented, privacy-reviewed manual evidence process and must not self-grant membership.
- Admin operations require actual MFA enrollment and a verified challenge/step-up check; test both missing-MFA denial and successful authorized synthetic MFA flow. A UI state alone is not evidence.
- Account deletion requires recent reauthentication and verifies Auth/session revocation plus defined deletion/retention results across tenant rows, object storage and documented third-party/backups. Until this complete service exists, mark deletion NOT IMPLEMENTED / FAIL for phase exit, not PASS.
- Privacy defaults: self-only private account data, directory opt-in false, consent changes scoped to the correct user/tenant, and no unauthorized profile discovery.
- Audit and abuse controls: record security-relevant actor, subject, tenant, event and time without secrets/content; verify retention, access restrictions, alerting and abuse response ownership.

### B. University isolation and dynamic destinations

- Inventory every application table, view, RPC, trigger and Storage bucket/policy. For every private row, verify a non-null `university_id` or record an explicitly approved/tested exception. `ub_profiles` currently lacks the tenant key and blocks an unqualified “every private row is tenant-scoped” claim.
- Verify RLS is enabled and effective for each exposed table; enumerate all policies and grants, including policies that may be OR-combined, views, function owners, service-role bypasses and Storage policies.
- Tenant A may access only A-authorized directory/academic rows. Tenant B, anonymous, pending, suspended, revoked-domain and wrong-domain actors must not read or mutate A-private rows. Repeat in both directions.
- For every write-denial case, attempt insert/update/delete using the user-scoped role and then inspect as the fixture owner that no unauthorized change occurred. Do not assert from client error text alone.
- Private Storage: create one synthetic object in each tenant; test authorized same-tenant read/write/delete and cross-tenant guessed path, direct URL and signed URL behavior, expiry and membership/domain revocation. Verify no object becomes public or survives deletion contrary to the approved retention policy.
- Posts, files/resources, messages, AI answers/citations, snippets and search: currently disabled, frozen, or not implemented. Verify ordinary clients cannot use any disabled route/RPC/table/Storage path. If any are later enabled, add explicit per-tenant read/write/search/citation and direct-link tests before release.
- Dynamic account type and destination: test that available university/faculty/department/program choices derive from server-verified eligibility and active membership, and that changing a client-side selector or URL cannot reach an unauthorized university page.
- General pages must contain no private tenant data. University-customized user pages and authority records must derive from verified university/faculty/department/program/course/domain/moderation-owner data.

## 6. Phase exit criteria

Do not call the foundation verified until all are true:

1. The exact deployed candidate commit and migrations are independently reviewed and recorded.
2. Every exposed table/view/function/bucket has a documented tenant/privacy classification, effective least-privilege grant and verified RLS/Storage policy; the global-profile exception is resolved.
3. All synthetic cross-tenant read/write cases pass for both A→B and B→A, plus anonymous, pending, suspended, revoked-domain and role-escalation cases. No unexplained FAIL or untested required control remains.
4. Secure email/login/reset/session/revocation, account deletion, admin MFA, rate limits, abuse controls, privacy defaults and authority-review workflows are implemented and have evidence—not just UI or SQL proposals.
5. Direct links, search/snippets, Storage, and any enabled private messages/AI/citations are tenant-isolated. Disabled features are proven unavailable to ordinary users.
6. Evidence is sanitized, reproducible, retained with hashes and reviewed by an independent security owner. All findings are fixed and retested.
7. Production access remains disabled until a separate deployment review and launch approval.

Until then, status stays **NO-GO** and the next recommendation remains in this foundation phase.

## 7. Evidence matrix fields

Use the CSV template as a run log. Each row has a stable case ID and expected behavior; blank observation/evidence fields must be completed by the tester. `outcome` is prefilled `NOT TESTED` intentionally. Required fields include commit/migration checksums, disposable project ref and software version, synthetic actor type/tenant/status, target tenant/resource, operation, expected and observed result, response/affected-row evidence, correlation ID, UTC timestamp, restricted evidence URI and SHA-256, tester, independent reviewer, remediation, and rerun result. Never place credentials, tokens, raw emails or personal data in a row.
