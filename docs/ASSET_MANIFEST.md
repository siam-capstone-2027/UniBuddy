# UniBuddy asset manifest

## Active placement map

| File in `public/` | Put/use on | Current use / accessibility | Status |
|---|---|---|---|
| `assets/abstract-campus-animation.svg` | `index.html` home hero, right visual column | Campus/building illustration; descriptive alt text; lazy-loaded | Active |
| `assets/generated/hero.svg` | `welcome.html` introduction | Welcome illustration; descriptive alt text; lazy-loaded | Active |
| `assets/generated/library.svg` | `courses.html` course-library introduction | Course library illustration; descriptive alt text; lazy-loaded | Active |
| `assets/generated/upload.svg` | `upload.html` upload preview area | Upload illustration; descriptive alt text; lazy-loaded; no upload is sent | Active |
| `assets/generated/community.svg` | `community.html` introduction | University community illustration; descriptive alt text; lazy-loaded | Active |
| `assets/generated/alumni.svg` | `alumni.html` introduction | Alumni/mentoring illustration; descriptive alt text; lazy-loaded | Active |
| `assets/generated/ai.svg` | `index.html` Ask Buddy card and `ai.html` introduction | Shared AI-assistant illustration; descriptive alt text; the product is a local demo, not a live model | Active |
| `assets/generated/empty-state.svg` | `index.html` study-library card/empty state | Empty library illustration; descriptive alt text; lazy-loaded | Active |
| `assets/icon.svg` | Site favicon across HTML routes | Small brand icon | Active |
| `assets/brand/icon-192.png`, `assets/brand/icon-512.png` | `manifest.webmanifest` installable app icons | PNG derivatives generated from supplied `assets/brand/unibuddy-icon.svg` | Active |
| `assets/brand/unibuddy-icon.svg` | Brand source / future icon use | Supplied standalone brand mark; current header uses inline SVG | Available, not used directly |
| `assets/brand/unibuddy-logo.svg` | Brand source / future logo lockup | Supplied logo; current header uses inline wordmark and icon | Available, not used directly |

## Placement rules

- Keep the illustration SVGs under `public/assets/generated/`; reference them with page-relative `assets/generated/<name>.svg` paths from root-level route pages.
- The home-only campus illustration stays at `public/assets/abstract-campus-animation.svg` because `index.html` references that page-level hero visual.
- Keep brand/source artwork in `public/assets/brand/`; use SVG for scalable in-page graphics and the 192/512 PNG derivatives only for the PWA manifest.
- `public/assets/generated/` also contains the original media-generation JSON sidecars. They are supporting provenance/production files, not browser assets; keep them beside the generated SVGs for future updates.
- Do not place user-uploaded files in this public asset directory. Production user files belong in the private `ub-private` storage bucket only after malware, rights and moderation review is implemented.

## Rights and source status

These graphics and the static university/course catalogue came from the owner-supplied repository archive. It did not document every asset creator or a redistribution/license grant. Confirm ownership, creator attribution, AI-generation terms and permission for public/commercial reuse before deployment. Similarly, the catalogue and university list are not independently verified; the database seed intentionally marks every row unverified. Keep proof URLs and review dates with each approved record.
