# UniBuddy — Production Status

**Assessment date:** 26 December 2026  
**Current phase:** Secure accounts and university isolation — implementation in progress; verification blocked  
**Launch decision:** **NO-GO. This is an early preview, not a production-ready system.**  
**Evidence scope:** local source inspection, static checks, mocked client calls and Chromium preview tests. No deployed project or real credentials were supplied; no SQL was executed. Nothing below is a live production certification or a claim that the system is hacker-proof.

## 1. Executive summary

The supplied `UniBuddy_Updated_Preview.zip` was the baseline. The existing design, brand, catalogue and roadmap were retained. This update focuses on account and tenant boundaries and explicitly freezes non-foundation backend features. Public configuration is empty and an extra `enableExperimentalBackend: false` gate prevents client activation merely by adding keys. Do not put real personal information into the preview.

**Production ready:** Nothing is asserted production ready. Local static website/preview behavior passed the checks listed below, but it has not been deployed or live tested.

**Implemented in source, not live verified:** A follow-on Supabase migration proposes confirmed-email and verified-domain eligibility, verified academic hierarchy checks, student/teacher/alumni membership requests with academic fields, default-private global profiles, opt-in directory records, role checks, and a minimal audit trail. UI asks for university, faculty, department, degree program and joining/passing years. Existing password signup/sign-in/reset client code is present and its script order was corrected. Existing core policies and the new migration are not executed or proven.

**Not implemented / major blockers:** real account deletion; trusted membership and authority review tooling; alumni verification without an eligible university email; admin 2FA enforcement; operational rate limits and abuse monitoring; complete audit/retention; live database/storage/authorization tests; security review; trusted data onboarding and user privacy workflows. No cross-university denial claim can be made until those tests pass. Finish this phase before any new feature phase.

## 2. Source changes made in this update

- `backend/supabase/migrations/202612260002_account_isolation.sql`: proposed server-side eligibility, hierarchy validation, private defaults, audit table and feature freeze. It follows the existing `202612260001_unibuddy_core.sql`; neither migration has been run here.
- `backend/supabase/tests/tenant_isolation.sql`: **unexecuted** transaction-rollback SQL test proposal for synthetic tenants and role checks. It cannot substitute for HTTP, storage, direct-link, search and other live tests.
- `public/assets/config.js`, `public/assets/backend-client.js`: explicit disabled-by-default backend gate, eligible universities/verified hierarchy RPCs, validated academic request payload.
- `public/assets/auth-page.js`, `public/login.html`, `public/signup.html`: dependent verified university/faculty/department/program selection and year fields; teacher/alumni approval remains pending.
- `public/reset-password.html`, `public/login.html`, `public/signup.html`: load the backend adapter before account page code. This corrects an existing initialization-order issue.
- `public/assets/site-ui.js`: associates custom dropdowns with explicit labels as well as wrapping labels.
- `tests/account-foundation-check.cjs`, `tests/account-browser-check.cjs`, `tests/api-check.cjs`, `package.json`: static/mocked regression checks and script registrations. `docs/LOCAL_TEST_EVIDENCE.txt` records the final local output.
- `README.md`, `backend/README.md`, `PRODUCTION_STATUS.md`, `PRODUCTION_STATUS.pdf`: handoff and limitations.
- No original files were intentionally removed. Existing feature roadmap and supplied artwork remain in the archive.

## 3. Account and authorization status

- **Email verification:** Core Supabase config requests email confirmation. Proposed SQL checks the actual `auth.users.email_confirmed_at`, not client metadata, plus an exact, administrator-verified university email domain. Email delivery, confirmation, change of email, recovery, spoofing resistance and provider configuration are **not live tested**. A domain match proves mailbox control, not student, faculty or alumni status.
- **Password login/reset:** Existing browser adapter calls Supabase Auth. Reset and sign-in are wired in source, but no real delivery, expiry, recovery, credential-stuffing defense, concurrent session or edge-case tests were possible. Auth reset flows use browser-held tokens; XSS protection and a reviewed session architecture are launch blockers.
- **Session handling:** Existing client uses `sessionStorage`, refresh and sign-out. Local mocked sign-in/out passed; XSS, token rotation/revocation, tab behavior, device/session controls and recovery in real Auth are unverified. Browser storage is accessible to same-origin JavaScript.
- **Account deletion:** **Not implemented.** There is no deletion endpoint, UI, reauthentication, storage purge, retention/legal-hold process or verified deletion confirmation. A complete service must remove/revoke sessions and personal data across Auth, tenant records, object storage, backups and third parties, subject to documented legal obligations. Do not present a request queue as completed deletion.
- **Account details:** Membership requests now capture requested role (`student`, `faculty` as teacher, or `alumni`), university, verified faculty, department, program, admission/joining year and passing/probable passing year. Checks are proposed both in client and SQL, including same-university composite foreign keys and hierarchy verification. Data remains in a pending request; there is not yet a full user-editable university-specific profile. Years are bounded but not authoritative proof.
- **Role/authority:** No client grant is added to mutate memberships; pending self-requests do not become memberships. Proposed role checks use trusted membership rows, and eligibility must remain valid. Teacher, alumni, moderator and admin access require a trusted human verification/approval workflow that does not yet exist. A student cannot self-approve a teacher or admin role under the proposed grants, but this is **not proven against a running database**.
- **Alumni route:** An alumni type and manual review request exist only for people who can confirm an approved university domain. An alternate route for alumni without such email and its privacy-safe evidence handling are **not implemented**.
- **Admin MFA / abuse controls:** No admin console or enforcement of MFA, recent reauthentication, rates, CAPTCHA, account lockout, operational monitoring or alerting is implemented. Supabase or gateway settings must be configured and verified; an MFA enrollment checkbox alone is not enforcement.
- **Audit:** The migration proposes an RLS-protected minimal membership/request-change log without note/email content and no ordinary client grants. It is not tamper-proof, not independently retained, not alerting, and not a complete admin/Auth/storage audit. Actor identity for privileged operations must be designed and tested.
- **Privacy defaults:** Global `ub_profiles` becomes self-only in the follow-on migration; directory opt-in is false. A consent/preferences UI does not exist. The global account profile is an explicit exception to “every private row has university_id”; it has no tenant column, so the requested model is **not fully satisfied**. Design and migrate university-specific profile rows before launch. Membership request and audit rows have `university_id`; review all existing and future tables individually.

## 4. University isolation and feature freeze

- The existing core includes tenant identifiers and RLS on application tables, composite foreign keys for hierarchy, membership helpers, a private storage bucket and conversation membership checks. The new migration proposes that eligibility is checked on each membership helper call, including domain revocation or university suspension. The complete schema and every policy/function still need independent live review; owner/service roles and other permissive policies can bypass intended protections.
- The follow-on migration **revokes ordinary client grants** to resources, posts, comments, reactions, conversations, messages, events, RSVPs and reports; revokes the conversation-creation RPC; and removes the named private-storage read/write policies. This is a proposed change only until applied and tested. Existing unrelated/broad storage policies in an existing project could still grant access; use a new disposable project and review all policies. No feature freeze is guaranteed merely by the static UI gate.
- The provided SQL test checks a cross-tenant academic read, revoked post/message access, attempted cross-tenant writes, attempted role escalation and unconfirmed email, in a rolled-back synthetic setup. **NOT RUN**. It does not prove the Storage HTTP API, signed URLs, all row operations, direct links, AI, search, or side channels. A service key can bypass RLS; never ship one to a client.
- Private university-specific files, posts, messages, AI answers, citations, snippets, search results and direct links must all be proven isolated under user A/B, pending, suspended, unauthenticated and revoked-domain conditions before launch. No live AI or private search exists. Signed URLs, if introduced, are bearer credentials and may remain valid until expiry even after membership revocation; use short lifetimes and test revocation behavior.
- Public preview catalogue content is owner-supplied static sample data, not a private tenant database. It includes AIUB-specific sample material and is not a completed generalized common-page / university-customized authenticated experience. Verify authority and redistribution rights and distinguish public catalogue records from private user data.
- Faculty, department, degree, course, domain and moderation-owner authority verification are not operational. The new request selector only returns hierarchy records explicitly marked verified, but the actual independent authority process and verified evidence are absent. The supplied seeds are unverified; therefore no real institution is eligible by default.

## 5. Service and feature inventory

- **Backend:** Supabase schema/client proposal only; configuration off; no deployed server, service key, project, trusted reviewer or operational runbook supplied.
- **Database:** SQL source and static checks only. Migrations, RLS, grants, function ownership, triggers, transactions, seed import and performance **not tested on PostgreSQL/Supabase**.
- **Storage:** Original private bucket and resource policies are scaffolded; the new migration proposes dropping named access policies. No live bucket, object upload/download, cross-tenant guessed URL, signed URL, virus scanning, quotas, retention or deletion tests. Actual bucket isolation is unverified.
- **AI:** Floating Buddy and deterministic local helper are preview only. No connected model, server-side retrieval, tenant-aware indexing, citations, consent, safety evaluation or private-data isolation exists. Do not send private prompts to the demo.
- **Payments / earnings:** Preview only; no provider, checkout, ledger, payouts, KYC, fraud, refunds, tax or legal review.
- **Moderation:** Preview UI plus original report schema; hardened migration freezes client report access. No trusted moderation queue, owner assignment, abuse response, takedown or appeal process.
- **Messaging:** Original client/schema scaffold exists, but hardened migration freezes access; no live delivery, real-time service, participant lifecycle, attachments, retention or safety review.
- **Social/files/events:** Preserved as preview/roadmap; hardened backend migration freezes associated access. Upload scanning, copyright/rights review, abuse controls and moderation are missing.
- **University and course directory:** Static sample exists; trusted verification and dynamic per-user personalized catalogue beyond the request selector are not finished. Records and domains must be authorized by the university.
- **Domain / sitemap / robots / Search Console:** No actual domain, DNS, TLS deployment, hosting verification or Search Console ownership was supplied or tested. `scripts/build-site.cjs` can generate domain-specific `sitemap.xml` and `robots.txt` for a chosen `SITE_URL`; neither generated file is included in this source preview. Search Console verification and sitemap submission have not been performed. Robots/noindex are not access controls. Existing host configs are scaffolding and must be reviewed on the chosen host.

## 6. Tests and evidence

Full local output is preserved in `docs/LOCAL_TEST_EVIDENCE.txt`. Evidence was generated locally in this workspace using Node 24, Python, and headless Chromium; it is not live service evidence. Reproduce with `npm run dev` in one terminal and `npm test` in another. `CHROMIUM_PATH` can override the executable path. 

- **PASS — `npm run test:api`:** mocked auth/client contract, selected tenant and validation only. No server enforcement.
- **PASS — `npm run test:account`:** static SQL-string guardrails, academic-field presence and mocked disabled gate/invalid request. SQL is not parsed or executed.
- **PASS — `npm run test:schema`:** static assertions on the original migration and seed; not a security audit or SQL execution.
- **PASS — `npm run test:assets`:** local referenced assets found across 51 HTML routes.
- **PASS — `npm run test:domain`:** local host-aware canonical, robots meta and auth origin in Chromium; not live DNS, sitemap or Search Console.
- **PASS — `npm run test:browser`:** 408 route/theme/viewport loads (light/dark; widths 320, 390, 768, 1440), no reported layout/JS/asset issues in the scripted checks. This is not an accessibility audit or a test of every device.
- **PASS — `npm run test:dropdown`:** mobile/desktop home dropdown and overflow scripted checks.
- **PASS — `npm run test:hierarchy`:** shared shell and static sample hierarchy; 51 routes, 14 universities, 5 faculties, no reported issues. These counts are not university authority verification.
- **PASS — `npm run test:account-browser`:** mocked confirmed-session, verified option cascade and pending request payload in Chromium. No actual email, Supabase, reviewer, role assignment or RLS was involved.
- **FAIL (fixed during development):** first mocked account-browser attempt exposed an existing auth script initialization-order problem; script order was fixed and the final test passed. An earlier version of the test also had a test-harness variable scoping error, corrected before rerunning.
- **NOT TESTED — live security:** `backend/supabase/tests/tenant_isolation.sql`, migrations, RLS, storage, direct URLs, signed URLs, cross-university HTTP read/write, domain revocation, email deliverability, MFA, rate limits, deletion, and real login/recovery. No database server, Supabase CLI/Docker, credentials or live environment were provided.
- **NOT TESTED — production operations:** multi-browser/device accessibility, load, backups/restore, incident response, DNS/TLS, live SEO, Search Console, moderation, AI, payments and third-party reviews.

A PASS above is limited to the named local test; it does not mean the product is secure or ready to launch.

## 7. Asset list and placement

- `public/assets/abstract-campus-animation.svg` — home hero.
- `public/assets/generated/hero.svg` — welcome; `library.svg` — courses; `upload.svg` — upload preview; `community.svg` — community; `alumni.svg` — alumni; `ai.svg` — home AI card and AI page; `empty-state.svg` — home empty state. The generated folder also contains a README and four image-generation JSON sidecars.
- `public/assets/icon.svg` — favicon; `public/assets/brand/unibuddy-icon.svg` and `unibuddy-logo.svg` — brand sources; `icon-192.png` and `icon-512.png` — manifest icons. Shared header/footer use inline SVG and UniBuddy wordmark. The existing `docs/ASSET_MANIFEST.md` and `docs/ASSET_LIST.pdf` provide the prior detailed map.
- Shared runtime scripts/styles remain in `public/assets/`; static catalogue inputs remain in `public/data/`. Preview artwork was supplied in the archive; creator, license and redistribution rights are unverified. Never put private uploads in public asset folders.

## 8. Launch blockers and security risks

1. No live cross-tenant denial evidence; no independently reviewed migration or complete table/column/RLS inventory. Global profile currently lacks `university_id`. RLS can be bypassed by owners/service credentials and misconfigured broader policies.
2. Unverified identity, approved domains and institutional authorities; teacher/admin escalation defenses have not been exercised end to end; no administrator MFA enforcement.
3. Missing account deletion, privacy and consent controls, retention schedule, backup erasure strategy and user-access process.
4. No verified rate limiting, abuse prevention, security alerts, complete audit, recovery, operational ownership or incident response. Session tokens in `sessionStorage` increase impact of XSS; existing CSP is not yet strictly enforced.
5. No live private-storage/URL tests; no malware/rights review; no safe re-enable criteria for social, messaging, AI or files.
6. No verified hosting/domain/TLS, legal terms, university permission, asset licenses, accessibility audit, monitoring or backup/restore evidence.

## 9. Exact next steps — remain in this phase

1. Keep `enableExperimentalBackend: false`, empty public config, and all non-foundation features frozen. Do not put real data in the preview. Choose a disposable Supabase project and assign a security owner.
2. Independently review both canonical migrations, all grants, SECURITY DEFINER search paths/ownership, all RLS including storage, audit retention and role provisioning. Redesign the global profile into tenant-scoped private rows or document and approve a rigorously self-only global identity exception. Do not apply unreviewed legacy migrations.
3. On the disposable project only, apply migrations and synthetic seeds. Confirm Auth email confirmation and redirect allowlists, configure test domain records and verified synthetic hierarchy, and run the SQL test plus a comprehensive automated HTTP test matrix for both tenants. Record commands, database version, non-sensitive request/response evidence, failures and fixes. Add B-to-A, anonymous/pending/suspended/revoked-domain, read/insert/update/delete, direct IDs, storage, signed URLs and privilege escalation cases.
4. Build a trusted, MFA-enforced reviewer service and immutable/controlled audit pipeline. Verify universities, domains, faculties, departments, degree programs, courses and moderation owners against their authorities. Define and test teacher and alumni verification (including no-university-email path); no user-editable metadata may grant roles.
5. Implement and test password policy, verified email delivery/change/recovery, server-enforced rate limits and abuse controls, sessions/revocation, and complete account deletion with reauthentication, object and backup retention handling. Add privacy settings and per-university account fields.
6. Conduct independent security and privacy review, fix findings, rerun the full cross-tenant matrix, and validate accessibility, incident response, backups and restore. Preserve evidence and update this report. Only after this phase passes should a separately scoped, individually reviewed feature such as private files be considered; AI, payments and messaging remain disabled until their own controls and tests pass.
