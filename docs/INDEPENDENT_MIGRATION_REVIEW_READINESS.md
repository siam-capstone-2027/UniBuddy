# UniBuddy — preliminary migration review and disposable verification readiness

**Assessment date:** 26 December 2026 (Asia/Dhaka)  
**Stage:** Preliminary source-level review complete; independent human review and disposable Supabase execution are **BLOCKED / NOT TESTED**.  
**Decision:** **NO-GO.** Do not apply these migrations to production, a shared project, or a project containing real data.  
**Base reference:** User reported commit `fae9f08`. The supplied archive contains no `.git` directory or commit metadata; the claimed base and exact tree are **NOT VERIFIED**.

> This is a bounded static review by the assistant, not an independent human DBA/security sign-off, legal review, or proof that PostgreSQL/Supabase will enforce the intended behavior. Findings below are source observations and questions to resolve; no live exploit or service test was performed.

## Executive conclusion

The two canonical migrations contain useful defensive intent: tenant-keyed academic/application rows, RLS policies and narrow grants, confirmed-email/domain eligibility, pending membership requests, self-only profile reads in the follow-on migration, a private Storage bucket, and a feature freeze. They remain unexecuted proposals. There is no live evidence for SQL validity, effective RLS, role boundaries, Storage behavior, migration ordering, or the 35-case matrix.

The main readiness blockers are: (1) exact commit/source identity is not confirmed; (2) no independent human review or Postgres/Supabase runtime is available; (3) `ub_profiles` has no `university_id`, so the stated all-private-rows tenant rule is not met; (4) report target references are not bound to a target tenant/object; (5) the “feature freeze” drops only named Storage policies and must be checked against the complete policy inventory; and (6) account lifecycle, trusted authority review, admin MFA, rate limits, abuse response, and complete audit/privacy workflows are not implemented. The 35 matrix rows stay **NOT TESTED**.

## Scope and evidence captured

Reviewed source files:

- `backend/supabase/migrations/202612260001_unibuddy_core.sql` — fresh-project core proposal.
- `backend/supabase/migrations/202612260002_account_isolation.sql` — follow-on account/isolation proposal.
- `backend/supabase/tests/tenant_isolation.sql` — rollback-oriented SQL test proposal.
- `docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md` and `docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv` — prior preparation artifacts.
- `public/assets/config.js` — checked that experimental backend is disabled and public URL/key values are empty.

Local tool checks: `.git` is absent; `psql`, `postgres`, `supabase`, and `docker` are unavailable. An offline SQLGlot 30.40.0 parse smoke produced 155 statement nodes for migration 001 and 40 for migration 002, but respectively 82 and 12 were opaque `Command` nodes because PostgreSQL/Supabase constructs (including RLS policies, grants, PL/pgSQL functions and DO blocks) are unsupported. **This is not SQL syntax validation and is not counted as a migration pass.** No SQL was executed and no live credentials/project were used.

Source inventory from text inspection (not database inventory): migration 001 declares 19 application tables, RLS enabling for those 19, 37 policy definitions, 8 functions and 2 triggers. Migration 002 adds 2 tables, 8 functions, 3 triggers, and replacements/revocations. These counts do not prove completeness; inspect the deployed catalogs after applying to a disposable project.

## Findings and required disposition

Severity labels indicate readiness priority, not a confirmed exploitability rating.

### MR-01 — P0: exact candidate tree and migration hashes are unknown

**Observation:** The reported `fae9f08` cannot be checked against this archive because it has no Git metadata. No migration SHA-256 values have yet been recorded in the live evidence matrix.  
**Disposition:** Obtain a verified checkout or signed/source-controlled export of the claimed commit; compare the complete tree with this archive; compute and record hashes for both canonical migrations, seed files, app bundle, and test plan. Have the reviewer approve those exact hashes. Stop if any mismatch appears.

### MR-02 — P0: migrations are fresh-project proposals; execution semantics are unverified

**Observation:** Migration 001 describes itself as fresh-project-only and starts a transaction. Migration 002 assumes 001’s objects and adds columns/constraints; neither migration has been run. Applying to a legacy/shared database can leave unexpected policies, grants, triggers, or table definitions. The archived legacy SQL is explicitly outside this review and must not be applied.  
**Disposition:** Use a new disposable Supabase project with synthetic data only, after human review. Capture exact PostgreSQL/Supabase versions and migration hashes. Review the complete resulting schema and all catalog policies/grants/functions after each migration. Do not “test” by applying these to production or a populated project.

### MR-03 — P1: global profile does not satisfy the all-private-rows tenant-key requirement

**Observation:** `ub_profiles` is keyed by `user_id` and has no `university_id`. Migration 001 allows same-university member reads; migration 002 changes the SELECT policy to self-only. The latter is a safer default, but still does not meet the explicit requirement that every private row have `university_id`.  
**Disposition:** Prefer a tenant-scoped private profile relation with composite tenant keys and explicit per-university data ownership. If a global identity record is retained, document it as a narrow, privacy-reviewed exception and demonstrate self-only access through all table, view, RPC, backup/export, and admin paths. Do not mark the universal tenant-key requirement complete until resolved.

### MR-04 — P1: report target is not constrained to the declared university or target type

**Observation:** `ub_reports.target_type` is enumerated and `target_id` is a free UUID; there is no foreign key or server-side validator tying the target row to `university_id`. The migration 001 reporter-insert policy checks the caller identity and membership in the caller-supplied university, but the visible policy does not establish that the target object belongs to that same tenant. Migration 002 revokes ordinary-client report access, so the route is frozen in the proposed final staging state.  **This is an integrity/abuse-design gap in the source proposal, not a finding that cross-tenant report contents were live-readable.**  
**Disposition:** Keep reports disabled. Before any re-enable, route through a reviewed server function that resolves `target_type` to the actual target table, verifies target existence and matching tenant, validates eligible report fields, and audits reviewer actions. Test forged target IDs, wrong-tenant targets, deleted targets, and each target type.

### MR-05 — P1: final feature freeze is not a full project-wide policy audit

**Observation:** Migration 002 revokes ordinary grants on the named non-foundation tables, revokes `ub_create_conversation`, and drops two named policies on `storage.objects`. It explicitly notes that other pre-existing broad Storage policies may remain. On a clean disposable project this is narrower risk, but named drops do not prove there are no other policies, views, RPCs, grants, buckets, default privileges, or exposed routes. The `service_role`/owner class also requires separate handling because privileged roles can bypass RLS.  
**Disposition:** Inventory all `pg_policies`, table/column grants, `information_schema`/`pg_catalog` exposed objects, functions and ACLs, views, triggers, buckets and Storage policies. Prove each disabled feature is denied over user-scoped Supabase HTTP and Storage APIs. Do not rely on UI hiding or client config as authorization.

### MR-06 — P1: authority verification is a data convention, not an operational workflow

**Observation:** Email-domain rows carry a status and timestamp, and academic rows have verification-status fields. The migration checks `verification_status='verified'`, but this source does not establish who verified the institution/domain/faculty/department/program/course, what evidence they used, or how changes/revocation are independently reviewed. `verified_at` is not part of the eligibility predicate. No trusted reviewer console/service or independent audit evidence exists.  
**Disposition:** Define an owner-approved verification process and evidence record (who, when, source, scope, expiry/recheck, revocation, dual control where appropriate). Keep domain and hierarchy rows unverified until independently approved. Email-domain control is not proof of student/faculty/alumni status.

### MR-07 — P1: audit is minimal and may lack actor attribution for privileged provisioning

**Observation:** `ub_security_audit` is described as minimal, has no client grants, and its trigger assigns `actor_id=auth.uid()`. Service-role/background provisioning may execute without an end-user `auth.uid()`, leaving a null actor. The table alone provides no immutable external retention, alerting, complete Auth/admin/Storage coverage, or tested integrity controls.  
**Disposition:** Decide and test an explicit trusted actor identity for administrative automation; record reviewer/service principal, operation, subject, tenant, timestamp and correlation ID without sensitive content. Protect retention/exports and alerting outside ordinary client control. Verify that no ordinary role can update/delete audit rows and that audit behavior survives errors/rollback appropriately.

### MR-08 — P1: privacy opt-in is safely default-off but not user-operational

**Observation:** Migration 002 adds `directory_opt_in NOT NULL DEFAULT false` and filters the directory function by that field. It also comments that no browser grant changes the opt-in. This avoids accidental directory inclusion, but there is no user preference workflow to opt in/out or demonstrate consent.  
**Disposition:** Keep the directory unavailable or fully opt-out until an authenticated, scoped, auditable preference workflow and deletion/revocation behavior are implemented and tested.

### MR-09 — P1: account foundation exit controls remain absent

**Observation:** These migrations do not implement complete account deletion, alternate alumni verification without university email, faculty authority approval, enforced admin MFA/re-authentication, verified server-side rate limits, abuse operations, or complete session/recovery lifecycle. Pending role requests do not themselves create memberships in this SQL, but no operational reviewer workflow proves safe role granting.  
**Disposition:** Keep all role provisioning under a trusted server-side review path. Design and test secure email/recovery, session revocation, deletion across Auth/data/objects/backups, MFA, rate limits and abuse response before foundation exit.

### MR-10 — P2: selected self-delete policies omit active-membership checks

**Observation:** The `ub_posts_delete_self`, `ub_reactions_delete_self`, and `ub_event_rsvps_delete_self` policies use the row owner/user identity but do not also call `ub_is_member(university_id)`. This may intentionally permit a former member to delete their own content after leaving; it is inconsistent with a strict expectation that suspended/revoked users cannot perform any tenant mutation. It is not itself a cross-tenant read.  
**Disposition:** Decide the product/legal lifecycle policy. Either preserve self-cleanup as an explicit exception with a narrowly scoped test, or require active membership and use a separate deletion workflow. Test deletes after suspension, domain revocation and membership removal for both tenant directions.

### MR-11 — P2: SECURITY DEFINER ownership and search-path assumptions need catalog-level review

**Observation:** Functions generally set a search path beginning with `pg_catalog`, and many object references are schema-qualified. Several paths also include `public` and/or `auth`; source text alone cannot establish function owner, schema CREATE privileges, effective ACLs, `BYPASSRLS`, default privileges, or the deployed function body.  
**Disposition:** In the disposable project, record owners, `prosecdef`, `proconfig`, ACLs, schema privileges and role attributes for every function/trigger. Verify no untrusted role can create shadow objects in searched schemas, no service credential reaches the browser, and security-definer behavior is tested with real user JWT claims. Have the reviewer approve any hardening changes before execution.

## Test proposal coverage and gaps

`backend/supabase/tests/tenant_isolation.sql` is an unexecuted rollback-oriented proposal. It seeds synthetic A/B plus an unconfirmed user and makes a user-scoped role switch for a small set of assertions. It does not provide execution evidence. It does not replace external Auth and HTTP tests, and by itself does not cover the complete account lifecycle, every table/operation, every view/RPC, Storage HTTP paths, direct/signed URLs, search/snippets, MFA, rate limits, deletion, authority review, all suspended/revoked states, or production controls. Use the existing 35-case CSV as the run log and expand it if the final reviewed schema requires more cases.

For every denial, record the authenticated actor/tenant/status, exact operation/resource, request/correlation ID, status/body after redaction, affected-row check from a separate authorized fixture owner, migration hashes, DB version, UTC timestamp, tester/reviewer, evidence URI/hash, and remediation/rerun. Never put tokens, service keys, personal data, or unredacted email in the matrix.

## Safe next sequence

1. Obtain a verifiable checkout of `fae9f08` and reconcile it with the supplied archive; hash all reviewed inputs.
2. Have an independent human PostgreSQL/Supabase security reviewer review this report, both exact migrations, seed files, test, RLS/grants, definer functions, Storage and rollback plan. Resolve or explicitly accept findings in writing; no application of unreviewed SQL.
3. Decide the `ub_profiles` tenant-key design and report target binding; confirm final feature-freeze semantics and lifecycle of deletes after membership revocation.
4. Provision a new disposable Supabase project, synthetic identities/data and controlled test inboxes. Never use production credentials/data. Keep browser config off unless the reviewer authorizes a narrowly scoped staging test.
5. Apply only the approved migration hashes in order, save console output, then inventory the resulting catalog: tables/columns/constraints, RLS policies, grants, views, routines/owners/ACLs, triggers, buckets and every Storage policy.
6. Execute the SQL proposal only after reviewer approval, then run the complete user-scoped HTTP/Auth/Storage matrix for A→B and B→A, anonymous, pending, suspended, revoked-domain and role-change conditions. Verify no unauthorized writes via a privileged fixture owner; never use service role to assert user authorization.
7. Update evidence outcomes only when each test is actually run. Keep all 35 existing cases **NOT TESTED** until the disposable synthetic-data run produces evidence. Fix failures and retest; require separate security-owner sign-off before any later feature phase.

## Current verified / unverified boundary

**Verified locally:** public Supabase config is empty; `enableExperimentalBackend` is `false`; source files and test proposal were inspected; limited offline parser smoke was run with documented unsupported constructs.  
**Not verified:** exact reported commit, SQL syntax/execution, migrations, live Auth/email, grants, RLS, Storage, cross-university reads/writes, role escalation, MFA, rate limits, audit operations, deletion, authority review, or any production behavior. **Launch remains NO-GO.**
