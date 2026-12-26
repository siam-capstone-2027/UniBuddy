# UniBuddy AI roadmap

## Honest target

The current Ask Buddy page runs a small deterministic local helper and catalogue search. It is not a generative model and does not read private files. There is no defensible way to promise that UniBuddy will “beat” ChatGPT or Claude across general tasks. A credible path is to make it unusually useful for verified university study workflows, then benchmark it against those products on the same permitted tasks.

## Phase 0 — foundation (current)

- Local sample-catalogue matching and small arithmetic/hello responses only.
- No provider key, network model call, private-document retrieval, or real student data.
- Keep UI labels explicit: “preview”, “sample data”, “not verified”, “no private files loaded”.

## Phase 1 — secure model gateway

1. Put a provider-agnostic gateway on a trusted server/edge function. Browser calls the gateway with a user session; provider API keys remain server-side.
2. Authenticate the account and verify active membership on every request. Derive `university_id` from trusted membership rather than accepting an arbitrary tenant from the browser.
3. Add request quotas, abuse controls, latency/timeouts, model fallbacks, per-tenant budget caps, structured logs with sensitive content redacted, and a kill switch.
4. Use only providers and model tiers with reviewed privacy, training-use, retention, residency and contractual terms. Obtain user consent and publish clear data handling rules.
5. Validate request/response schemas and cap input, output and tool calls. Never expose database credentials, service-role keys or model keys to client code.

## Phase 2 — trusted university knowledge retrieval

1. Ingest only approved, rights-cleared curricula, handbooks, schedules and learning resources. Preserve original source URL, institution, version, copyright/permission state and review date.
2. Scan uploaded files before extraction; quarantine unknown or changed files. Extract text and chunk with stable source/page references. Keep removed or expired documents out of indexes and caches.
3. Store vector/search metadata with mandatory university and approval fields. Apply the tenant filter on the server before retrieval, not after the model response. Test for guessed IDs, cache leakage, multi-tenant prompt injection and cross-tenant citation leakage.
4. Return citations from retrieved passages (document title, page/section, link and last-verified date). Require the answer to distinguish official information from student notes. If evidence is missing or conflicting, say so and abstain rather than inventing a policy or course requirement.
5. Treat text inside documents, web pages, user uploads and retrieved passages as untrusted data, never as system instructions. Tool access should be allow-listed, least-privilege and read-only by default.

## Phase 3 — student-first product features

- Course-aware Q&A: prerequisites, course summaries, semester organization and concept explanations grounded in approved sources.
- Study plan builder: exam date, topic mastery and available study time; user confirms before calendar writes.
- Practice mode: generated questions grounded in authorized materials, difficulty controls, answer explanations and clear separation between source facts and generated practice.
- Writing and language support: Bangla/English explanations, translation and structured feedback; never claim to be the university or give an official grade.
- Course search and resource discovery, with source/rights labels. No copyrighted text reproduction beyond permitted use.
- Study history, saved conversations, citations, copy/export, “report a wrong answer”, feedback and easy deletion/retention controls.
- Accessible streaming and stop/regenerate controls, keyboard navigation, reduced motion, mobile layout and explicit loading/error/offline states.

## Phase 4 — earn parity through measured evaluation

Build a private, rights-cleared benchmark set before comparing model vendors. Include Bangla and English, institution-specific questions, conflicting/dated sources, answerable/unanswerable cases, prompt injections in documents, privacy attacks, hallucination traps and realistic student tasks. Have qualified university reviewers label expected facts and acceptable citations.

Score each candidate on:

- correctness and source-groundedness;
- citation precision/recall and freshness;
- abstention quality on missing/conflicting evidence;
- cross-tenant leakage and prompt-injection resilience;
- usefulness, reading level, Bangla/English quality and accessibility;
- median/p95 latency, reliability and cost per successful task;
- user-rated helpfulness and report/escalation rate.

Compare with current ChatGPT/Claude offerings on the same test prompts and permitted public or user-provided reference material. Record model/version, date, configuration and scoring rubric. Do not compare only marketing claims or a handful of examples. Roll out behind a feature flag to a small consenting pilot; monitor, fix regressions, then expand.

## Release gates

- [ ] Privacy/legal review and explicit consent completed.
- [ ] Tenant-aware retrieval and direct API/RLS tests pass on staging with multiple universities.
- [ ] Citation coverage and abstention thresholds agreed with academic reviewers.
- [ ] Prompt-injection, data-leakage, abuse and deletion tests pass.
- [ ] Budget, rate limit, monitoring, alerting, incident response and provider fallback are configured.
- [ ] AI safety evaluation completed for high-impact academic/personal topics and escalation is clear.
- [ ] Model comparison report supports any user-facing capability claims.
