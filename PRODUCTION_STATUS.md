# UniBuddy — Production Status

**Assessment date:** 26 December 2026 (Asia/Dhaka)  
**Current phase:** Independent migration review and disposable Supabase verification readiness — preliminary static source review documented; independent human sign-off and live execution blocked  
**Launch decision:** **NO-GO.** Nothing in this preview is certified production-ready.  
**Evidence boundary:** Local source review plus a successful local static/mocked/browser regression run. No deployed Supabase project, credentials, migrations, SQL execution, real email delivery, or live HTTP isolation test was supplied or performed. The user reported pushed commit `fae9f08`; the available archive has no `.git` metadata, so that base commit is not independently confirmed. This report makes no hacker-proof or production-ready claim.

## Executive decision

The security-foundation preview already contains a fail-closed backend switch, empty public Supabase configuration, account and university-membership request UI, two proposed SQL migrations, and a proposed tenant test. This handoff adds a preliminary source-level migration review to the disposable-environment plan and 35-case evidence matrix; these are preparation artifacts, not proof that a running service enforces its behavior or independent human sign-off. The local `npm test` suite passed; its account and database coverage is static or mocked, and its browser checks exercise the preview rather than a live backend.

**Verified in this handoff:** the backend feature gate defaults off; public config values are empty; the live verification plan, preliminary migration review, and 35-case matrix were prepared; and the local suite completed with exit code 0. No live test was run. Local evidence is in [`docs/LOCAL_TEST_EVIDENCE.txt`](docs/LOCAL_TEST_EVIDENCE.txt); the plan and blank evidence template are [`docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md`](docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md) and [`docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv`](docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv).

**Not verified:** live Supabase/Auth, migrations, RLS, Storage, cross-university denial, MFA, rate limiting, or account deletion. There is no live evidence to support enabling backend features or accepting real personal data. The foundation phase is not complete; do not start another feature phase.

## Handoff scope and changed files

This handoff **did not change application or backend behavior**. The supplied project already contained the source proposals listed below, but the environment did not include a disposable Supabase project, credentials, verified institutional reviewers, or a real deployment in which to safely implement and verify privileged account and tenant controls. Changing those controls without an environment to exercise them would create false assurance.

Files updated for this handoff:
- `docs/INDEPENDENT_MIGRATION_REVIEW_READINESS.md` — preliminary static review, prioritized findings, evidence limits, and safe review/execution sequence; explicitly not independent human approval.

- `docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md` — safe disposable-environment setup, run order, test groups and phase exit criteria.
- `docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv` — 35 planned cases with expected outcomes and evidence fields; every outcome starts `NOT TESTED`.
- `PRODUCTION_STATUS.md` and `PRODUCTION_STATUS.pdf` — refreshed detailed status and honest verification boundary.
- `docs/LOCAL_TEST_EVIDENCE.txt` — local test output, initial server-prerequisite failure, successful rerun, and explicit live-test boundary.
- `README.md` — links to the plan, matrix and status.

No application or backend source changed, and no source files were intentionally removed. Existing UI, brand assets, catalogue and feature roadmap are retained. Backend configuration remains empty and `enableExperimentalBackend` remains `false`. The previous local test log remains valid for the unchanged application source; this handoff only prepares tests and documentation.

## Current phase and source implementation

**Current stage:** preliminary static migration source review and disposable-verification readiness for the account and university-isolation foundation. Independent human review, SQL execution, implementation gaps, live setup and verification remain blocked. Do not use real personal data. The 35-case matrix is a template only; no matrix row has live evidence.

Existing foundation artifacts in the archive:

- Canonical migrations `202612260001_unibuddy_core.sql` and `202612260002_account_isolation.sql` — proposed tenant schema/RLS and account/isolation hardening; unapplied and unreviewed.
- `backend/supabase/tests/tenant_isolation.sql` — unexecuted limited rollback proposal; not HTTP/Storage evidence.
- `public/assets/config.js`, `backend-client.js`, and account pages — empty public settings, disabled gate, and preview request UI for role, university, academic hierarchy and years.
- `tests/` — local static, mocked and preview-browser checks.

**Source is not live implementation:** hierarchy seeds are unverified; trusted membership review is not operational.

## Secure accounts

| Requirement | Status | Evidence / remaining work |
|---|---|---|
| Edu-mail confirmation | **Source scaffold only** | Supabase config requests confirmation, and proposed SQL checks `auth.users.email_confirmed_at` plus an institution-verified domain. No real delivery, confirmation/change, redirect allowlist, spoofing, or recovery test. A domain match proves mailbox control only, not academic status. |
| Password login and reset | **Preview integration scaffold** | Browser adapter calls Supabase Auth; mocked/local checks only. No live login, reset email, token expiry, recovery, credential-stuffing defense, or password-policy validation. |
| Session handling | **Preview scaffold; security review required** | The browser adapter stores session material in `sessionStorage` and implements refresh/sign-out. No real token rotation/revocation, multi-tab/device test, session inventory, or XSS assessment. Same-origin JavaScript can access browser-held tokens. |
| Account deletion | **Not implemented — launch blocker** | No reauthentication-protected deletion endpoint or UI, Auth revocation, object/data purge, backup-retention process, or deletion confirmation. A request form or queue would not count as completed deletion. |
| Student/teacher/alumni account fields | **Request UI/source scaffold** | Requests carry requested role and academic fields. Years and hierarchy need server-side validation, trusted review, privacy decisions, and real persistence tests. No user-editable university-scoped profile workflow is complete. |
| Role checks | **Proposed server checks; not live verified** | Proposed membership helpers use trusted membership rows; a pending request should not grant a role. No real grant/policy tests prove that student accounts cannot escalate to teacher/admin. |
| Teacher/faculty verification | **Not operational** | Independent departmental/authority approval workflow, reviewer identity, evidence rules and audit are missing. |
| Alumni verification | **Incomplete** | Request route requires an eligible confirmed university email. Safe alternative for alumni without university email and its evidence/privacy handling are not implemented. |
| Admin MFA | **Not implemented/enforced — launch blocker** | No verified admin MFA requirement, recent-authentication enforcement, reviewer console or operational recovery control. A UI checkbox would not be enforcement. |
| Rate limits and abuse controls | **Not implemented/verified — launch blocker** | No verified server-side rate limits, abuse monitoring, lockout/CAPTCHA policy, alerting or incident response. Client-side limits do not suffice. |
| Audit | **Minimal source proposal only** | Proposed membership/request audit rows are not an independently retained, tamper-resistant or comprehensive Auth, admin, Storage and security audit system. No retention/alerting pipeline is configured. |
| Privacy defaults | **Partial source proposal** | `ub_profiles` is proposed as self-only and membership directory opt-in defaults false. Consent/preferences UX and a complete privacy/export/deletion lifecycle are absent. The global profile has no `university_id`, so the requested “every private row is tenant-scoped” model is not fully met. |

## University isolation

**Source-level intent:** core application records generally carry `university_id`; academic hierarchy uses same-university references; membership helpers and RLS are proposed; and the hardening migration revokes client access to non-foundation social, messaging, events, reports, resources, and named Storage policies. The membership request selector returns only verified hierarchy options in source. None of these claims has been exercised against a running Supabase instance.

**Isolation status: NOT VERIFIED.** The rollback SQL test is a proposal, not evidence. No cross-university read/write denial was tested over PostgreSQL/Supabase HTTP or Storage. There is no evidence for direct IDs/URLs, signed URLs, search, snippets, private files, messages, AI answers/citations, domain revocation, suspended users, pending users, anonymous access, or privilege escalation. Existing broad or permissive policies, owner/service roles, or a service key can bypass intended controls; the full deployed policy inventory must be reviewed.

Additional gaps:

- The global `ub_profiles` table does not have `university_id`; migrate to tenant-scoped private profiles or formally approve and test a narrowly defined self-only global identity exception.
- University, email-domain, faculty, department, degree program, course and moderation-owner authority must be established independently. Current seed records are not verified and no real institution is eligible by default.
- Dynamic verified university/hierarchy request options are scaffolded; complete per-user allowed destinations, common/public page boundaries and university-customized authenticated pages are not verified.
- Private bucket configuration and policies are source only. No object upload/download, cross-tenant guessed path, signed-link expiry/revocation, malware scanning, quota, retention or deletion test has run.
- Private AI retrieval, citations, search results, messages and user files are not live features. Keep them disabled until each has its own reviewed tenant boundary and tests.

## Independent migration review and live verification readiness

The source-level review and findings are documented in [`docs/INDEPENDENT_MIGRATION_REVIEW_READINESS.md`](docs/INDEPENDENT_MIGRATION_REVIEW_READINESS.md). This is a preliminary assistant review, not an independent human security/DBA approval. The user-reported commit `fae9f08` is unverified because the supplied archive has no `.git` metadata. The local environment has no `psql`, PostgreSQL server, Supabase CLI, Docker, project credentials, or disposable deployment. An offline SQLGlot smoke encountered many unsupported PostgreSQL/Supabase constructs and is **not SQL validation**. Neither migration was applied or executed.

Key source-level blockers noted for independent disposition: `ub_profiles` has no `university_id`; report target UUIDs are not server-bound to the stated target tenant/type (reports are revoked/frozen in the follow-on proposal); the feature freeze removes named Storage policies but cannot establish a complete project policy inventory; verification authority is not operational; audit actor attribution/retention and directory opt-in workflow are incomplete; and account deletion, alumni no-university-email route, enforced MFA, rate limits, abuse response, and complete session/privacy lifecycle remain unimplemented. These are source review findings/risks, not live vulnerability claims.

The disposable Supabase run plan is documented in [`docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md`](docs/SECURE_FOUNDATION_LIVE_VERIFICATION_PLAN.md). It requires exact source/migration hashes, independent human review before apply, a fresh isolated project with synthetic identities/data, user-scoped authorization assertions (not service-role assertions), redacted evidence, cleanup, and security-owner sign-off. Do not apply the proposed migrations to an unknown or populated project.

The fillable [`docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv`](docs/SECURE_FOUNDATION_EVIDENCE_MATRIX.csv) contains 35 planned cases across account lifecycle, MFA, abuse, audit, privacy, schema/RLS, tenant reads/writes, storage, frozen features, AI/search/direct links, dynamic destinations, authority verification, common/user pages and teardown. It records synthetic actor/tenant/state, operation, expected and observed result, affected-row check, request ID, restricted evidence URI plus SHA-256, commit/migration hashes, database version, time, tester/reviewer, outcome and remediation. **All 35 outcomes remain NOT TESTED.**

**Run guardrails:** only use a disposable project, synthetic accounts and controlled test mail; never use production credentials/data; never expose service-role tokens to browser tests/evidence; have an independent reviewer approve exact hashes first; stop on mismatch or unexplained result. The existing `tenant_isolation.sql` is an unexecuted partial proposal, not a substitute for authenticated HTTP, Auth and Storage tests.

**Phase exit:** do not enable the backend or move to another feature until a complete table/view/RPC/bucket inventory is reviewed; private rows have `university_id` or a documented and tested exception; RLS/grants and role boundaries are tested; all A→B/B→A, anonymous, pending, suspended and revoked-domain denials pass; account deletion, MFA, rate limits, authority verification and privacy lifecycle are implemented and evidenced; and a separate security owner signs the redacted, reproducible results.

## Feature and service inventory

| Area | Current status |
|---|---|
| Backend | Supabase browser adapter/schema proposal only. Public config empty; explicit experimental gate off. No deployed service or production secrets supplied. |
| Database | Two canonical SQL source migrations and seeds. Preliminary static review only; not validated/executed on PostgreSQL, performance-tested, or approved by an independent human reviewer. Archived legacy SQL is explicitly unreviewed and must not be applied. |
| Storage | Private bucket/policy scaffold only. No live bucket, isolation tests, scanning, approval, retention or deletion workflow. |
| AI / Buddy | Floating Buddy and deterministic local helper are preview/demo only. No connected model, tenant-aware server retrieval, grounded citations, safety evaluation or private-data isolation. |
| Payments / earnings | Preview/roadmap only. No payment provider, checkout, ledger, payout, KYC, fraud, refund, tax or legal review. |
| Moderation | Preview UI and schema scaffold only; follow-on migration freezes ordinary client report access. No trusted queue, authority owner, response/appeal workflow, or abuse operations. |
| Messaging / social | UI/schema scaffold and roadmap retained. Follow-on migration proposes freezing ordinary client access. No live delivery, attachments, participant lifecycle, retention or safety review. |
| Files / courses | Static catalogue and source data remain. Catalogue authority/redistribution rights are not established; user uploads/downloads are not production capabilities. |
| General and university-customized pages | Public static preview remains, including AIUB-specific sample catalogue material. A verified common-page model and per-user university-customized authenticated experience are incomplete. |
| Domain / DNS / TLS | No production domain or deployment supplied. Live DNS, TLS, host headers and redirect behavior are not tested. |
| Sitemap / robots | `scripts/build-site.cjs` generates domain-specific `sitemap.xml`, `robots.txt`, redirects and host configuration when run with `SITE_URL`. Production-domain build output is not part of the current evidence; these files are not access controls. |
| Search Console | Ownership verification, sitemap submission and indexing checks are not performed. |

## Local tests and evidence

**Latest local run on unchanged application source:** with the documented preview server running, `npm test` completed with exit code `0` using Node 24, Python and headless Chromium. One initial attempt before starting that prerequisite server stopped at the domain test with `ERR_CONNECTION_REFUSED`; after starting `npm run dev`, the complete rerun passed. This was a test setup failure, not a passing security check or live backend test. Output and limits are in `docs/LOCAL_TEST_EVIDENCE.txt`. The verification plan and matrix prepared in this handoff were not executed; they do not connect to a real Supabase project.

| Result | Test | Evidence and limit |
|---|---|---|
| **PASS** | `npm run test:api` | Mocked auth/client contract; no server enforcement. |
| **PASS** | `npm run test:account` | Static SQL/source assertions and mocked fail-closed gate/request behavior; no database execution. |
| **PASS** | `npm run test:schema` | Static SQL/seed guardrails; not SQL execution or an independent security audit. |
| **PASS** | `npm run test:assets` | Local references checked across 51 HTML routes. |
| **PASS** | `npm run test:domain` | Local host-aware canonical, robots and auth-origin checks; not DNS, production sitemap or Search Console. |
| **PASS** | `npm run test:browser` | 408 route/theme/viewport loads; zero reported scripted layout/interaction issues. Not a full device or accessibility audit. |
| **PASS** | `npm run test:dropdown` | Mobile/desktop dropdown, selection and overflow checks. |
| **PASS** | `npm run test:hierarchy` | Shared shell: 51 routes, 14 static universities, 5 static faculties, zero reported issues. Counts do not establish authority. |
| **PASS** | `npm run test:account-browser` | Mocked confirmation/session, verified-option cascade and pending request in Chromium; no actual email, Auth, reviewer, role, RLS or Storage. |
| **FAIL — setup, corrected** | First `npm test` attempt | The domain check could not connect to `127.0.0.1:8765` because the required preview server was not running. No application change was made for this; the documented server was started and the full suite rerun. |
| **PASS** | Complete local suite rerun | With `npm run dev` serving locally, all nine `npm test` scripts passed and the suite exited 0. This does not establish security or production readiness. |
| **NOT TESTED** | Live account/security | Real Auth, email, recovery, session security, deletion, MFA, rates, abuse controls, reviewer/authority workflow, migration execution, grants, RLS, tenant read/write denial and audit. |
| **NOT TESTED** | Storage and tenant surfaces | Storage HTTP, signed/guessed URLs, uploads, direct links, search, snippets, messages, AI retrieval/citations, cross-university denial and revocation. |
| **NOT TESTED** | Production operations | DNS/TLS, Search Console, live SEO, accessibility audit, load, backup/restore, monitoring, incident response, moderation, payments and third-party review. |

A **PASS** applies only to its named local check. No claim is made that the product is secure or ready to launch.

## Brand, UX, and assets

The supplied UniBuddy name and icon sources remain in the archive; shared shell branding is retained. `public/index.html` has an early-preview notice immediately after the header, and the page/browser suite reported no scripted route/theme/viewport layout problems. These checks do not replace a manual accessibility or production-device review. Smart buttons, dropdowns, arrows and responsive preview behavior remain preview UX, not production account capability.

Asset placement (full map: [`docs/ASSET_MANIFEST.md`](docs/ASSET_MANIFEST.md)):

- `public/assets/abstract-campus-animation.svg` — home hero.
- `public/assets/generated/hero.svg` — welcome; `library.svg` — courses; `upload.svg` — upload preview; `community.svg` — community; `alumni.svg` — alumni; `ai.svg` — home AI card and AI page; `empty-state.svg` — home study-library empty state. Generation JSON sidecars and README remain in that folder.
- `public/assets/icon.svg` — favicon; `public/assets/brand/unibuddy-icon.svg` and `unibuddy-logo.svg` — source artwork; `icon-192.png` and `icon-512.png` — manifest icons.
- Shared header/footer branding is rendered by the site shell; shared styles and scripts are in `public/assets/`; static catalogue inputs are in `public/data/`.

Artwork and catalogue were supplied in the archive. Creator, license and redistribution rights are not established. Do not store private uploads under `public/`.

## Launch blockers and security risks

1. **No live isolation evidence:** no executed migration, database policy inventory, or end-to-end cross-tenant denial test. A global profile row lacks `university_id`; broad policies and privileged roles need review.
2. **Identity and authority are unverified:** email-domain verification alone is not student/faculty/alumni proof. No operational institutional review, teacher/admin approval or alumni no-university-email path.
3. **Account lifecycle is incomplete:** no complete account deletion; session/XSS, password recovery, verified email change and privacy/export lifecycle are not live tested.
4. **Admin and abuse defenses are absent:** no enforced MFA/re-authentication, tested rate limits, abuse monitoring, alerting, complete audit retention or incident ownership.
5. **Storage and feature boundaries are unproven:** no Storage API/path/signed URL tests, scan/quota/retention, or safe re-enable criteria for files, social, messages or AI.
6. **No production operations evidence:** no domain/DNS/TLS deployment, Search Console, backup/restore, accessibility, legal/privacy review, asset license verification or university authorization.

## Exact next steps — remain in this phase

1. Keep `enableExperimentalBackend: false`, public Supabase values empty, and non-foundation backend features frozen. Do not enter real personal information. Obtain a verifiable checkout of `fae9f08`, reconcile the archive, and hash all reviewed sources.
2. Have an independent PostgreSQL/Supabase security reviewer review the exact canonical migrations, grants, every RLS policy (including Storage), function ownership/search paths, triggers, schema exposure and service-role boundaries. Resolve or document every finding; do not apply archived legacy SQL. Decide the tenant-scoped profile design and report-target binding.
3. Only after approval, create a fresh disposable project with synthetic users/data and apply the reviewed migration hashes in order. Execute the SQL proposal and comprehensive automated HTTP tests across users A/B, anonymous, pending, suspended and revoked-domain states. Cover read/insert/update/delete, guessed IDs/paths, direct links, Storage, signed URL expiry/revocation and attempted privilege escalation. Preserve redacted request/response evidence and failures/fixes.
4. Build a trusted authority/reviewer process for universities, domains, faculties, departments, programs, courses and moderation owners. Define independently verified teacher/faculty and alumni routes, including alumni without university email. Ensure user-editable claims never grant roles.
5. Implement and test verified login/recovery/email-change, server-enforced rate/abuse controls, admin MFA and recent reauthentication, session revocation, audit retention, privacy preferences, export and complete account deletion (Auth, tenant records, objects, backups and third parties, subject to documented legal obligations).
6. Conduct independent security/privacy review; fix findings; rerun all cross-tenant, Storage and account tests; verify backups/restore, accessibility, monitoring and incident response. Update this status with live evidence. Only after the foundation exit criteria pass should a separately scoped feature be considered.

**Recommendation:** Continue this same foundation phase. First obtain a verified checkout, complete independent human review of the exact migrations, resolve profile/report findings, then execute the evidence matrix in a fresh disposable project with synthetic data. No new feature phase is recommended until implementation gaps and live blockers are closed and independently verified.
