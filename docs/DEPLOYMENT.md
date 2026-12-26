# Domain, clean URLs, SEO and edge headers

This repository is a static preview plus a Supabase client/schema foundation. These deployment files improve the handoff; they do **not** deploy a backend, provide a firewall, complete Search Console registration, or certify production readiness.

## Build for a domain

1. Choose a static host and attach the custom domain there. Configure DNS and wait for the host's TLS certificate.
2. Set the build environment variable `SITE_URL` to the canonical HTTPS origin, for example `https://unibuddy.example` (no path, query or trailing path).
3. Run `npm run build`. The build generates a domain-specific `sitemap.xml`, `robots.txt`, clean-route rewrites, and headers from the current public HTML routes. Do not publish a build with `http://localhost` as its `SITE_URL`.
4. Deploy the `public/` directory. Netlify and Cloudflare Pages read `public/_redirects` and `public/_headers`; Vercel reads the root `vercel.json`.
5. Point all alternate hostnames (such as `www`) to one canonical host using a host-level redirect. The page metadata derives its canonical origin from the live request host, and password-reset redirects use that same origin. The host must also allow the corresponding auth redirect URL.
6. Verify the domain in Google Search Console using the verification method Google supplies. If using its HTML-tag method, put the public verification token in `public/assets/config.js` as `googleSiteVerification`; then rebuild and deploy. Submit `https://<your-domain>/sitemap.xml` in Search Console.

Existing `.html` links are redirected to clean URLs by the supported deployment configs. The local Python preview serves the original `.html` routes; it does not emulate host rewrites.

## What updates automatically

The runtime canonical and social metadata, plus auth redirect origin, follow the hostname that serves the page. The generated sitemap is a static artifact and therefore must be rebuilt and redeployed when the canonical domain changes. DNS changes alone cannot rewrite a sitemap or configure Search Console. A request-time sitemap would require a chosen server/edge runtime.

The sitemap intentionally lists only the public informational routes. Account, admin, message, profile, upload, and other application routes get `noindex,nofollow` metadata and are excluded from the sitemap. `robots.txt` is a crawler hint—not access control. Private data must remain protected by authenticated backend authorization and database/storage policies.

## Header and security boundaries

The generated host configurations set `nosniff`, a strict referrer policy, frame denial, a limited Permissions Policy, and HSTS. Serve the custom domain over HTTPS before relying on HSTS. The Permissions Policy disables camera/microphone/geolocation until those features have an approved implementation.

No “unhackable” firewall or zero-leak guarantee can be provided by frontend changes. A strict enforced Content Security Policy is still a launch gate: first move inline scripts/styles to reviewed external assets, identify exact AI/media/backend origins, and test a restrictive policy on staging. Current headers do not replace auth, server-side authorization, tenant RLS, secret management, vulnerability scanning, backups, incident response, or independent penetration testing.

## Still required before public launch

- Deploy and independently review the backend. Never put service-role keys or secrets in browser code.
- Exercise every tenant/RLS and private-storage policy with live, synthetic accounts across at least two university tenants.
- Add reviewed moderation, copyright/takedown, appeal, malware scanning/quarantine, and audit processes before public uploads or monetization.
- Connect and evaluate AI only through a server-side gateway; integrate payment/payout only after provider, legal, tax, fraud, and refund review.
- Stage and test account recovery, verified membership switching, rates/quotas, accessibility, responsive use, monitoring, backups, and recovery.
- Confirm licensing and verify every university/catalogue record before public or commercial use.