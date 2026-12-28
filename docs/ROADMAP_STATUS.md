# Roadmap Swink — release acceptance

Status 28 Dec 2026. This checklist separates source implementation, isolated tests, and actual production proof. Never mark a feature live solely because its code exists. `ROADMAP.md` remains the feature specification; this table is the release tracker.

| Scope | Source / isolated verification | Production gate |
|---|---|---|
| R0.1–R0.4 | Monorepo, schema, CI and decisions in repo; tests validate example documents | Main `19681df` checked and deployed |
| R1.1–R1.5 | SSR marketing, metadata, sitemap, reduced motion, local assets | `/studio/` and representative PJ demo routes 200; real low-end/mobile performance audit outstanding |
| R2.1 | Google OAuth + signed session + verified identity and paid entitlement; 34 API tests baseline | Google OAuth and dashboard verified end-to-end; actual Free gate passed |
| R2.2 / R2.3 | Vanilla JS six-step editor (not React), typed document; publish and plan tests; Free read-only, no export/publish; paid editor | Free, XRV and XLV browser QA passed; two synthetic pages published and removed. Private drafts now implemented with revision checks and paid-only ownership; production migration and rollout required. |
| R2.4 / R2.5 | Server slug validation and alias lookup; rename discovery outstanding | Slug availability UI implemented; rename/old slug redirect acceptance still needed |
| R3.1–R3.2 | Image compression and account-scoped media, 25/50 photo limits, DJ/Apartment extended cap; stream path and range fixtures | Avatar compressed to WebP 3,496 bytes, published image loaded 240×240, and exact QA object cleaned. Large streaming flag remains disabled; presigned upload not implemented (bounded streaming path instead) |
| R3.3–R3.4 | Explicit removal and orphan state handling; magic validation is not moderation | Scheduled orphan cleanup, content review/moderation policy and procedures needed |
| R4.1–R4.5 | Shared SSR renderer, slug/cache, 404/410/alias, sitemap shard, JSON-LD | Public renderer demo and source tests; actual creator-page lifecycle / sitemap verification pending |
| R4.6 | Scheduled plan-expiry, health ping and sitemap preparation in Worker | Cron and quota confirmation needed; do not force warm free services without review |
| R5.1–R5.4 | 6 niches, 3 Free + 5 XRV + 5 XLV templates, 5 DJ variants and configurable blocks; 83 fixed demos | Demo selectors, XRV Developer and XLV Apartment paid editor and publish verified |
| R6.1 / R6.3 | Fan capture/CSV and click-count endpoints exist | Signed-in account + consent/retention and click verification pending |
| R6.2 | Payment UI/merchant QR legacy not verified; no real money tests | OFF; merchant/account verification, reviewed payment provider and finance QA required |
| R7.1–R7.6 | Existing model adapter; candidate assistant adds six niches, selectable purpose, local bio variants, explicit apply, budget reservation (3/provider calls per creator, 30/project/day), external provider optional | Provider disabled until key, budget migration and actual model test; page-document generator, image alt and broader evaluation outstanding |
| R8.1–R8.2 | Custom domain lookup, CNAME verification and canonical rendering | Provider-level custom hostname TLS/ownership not yet verified: do not promise custom domain automatic SSL |
| R8.3 | Paid entitlement/expiry; private QR proof and staff approval code, fees calculated server-side | OFF until actual verified merchant, payment authorization and QA |
| R9.1 | Build-size and renderer tests | Controlled load test (not stress against shared free infra) and real-device QA pending |
| R9.2 | Privacy/terms/report static routes | Report server delivery and operational handling not yet verified |
| R9.3 | Paste/import parser with paid role gate | Live Linktree fetching intentionally not enabled without safe outbound URL checks; test import on paid account |
| R9.4 | Public SEO and sitemap metadata | Search Console ownership/indexing and monitoring proof needed |

## Release sequence
1. Dedicated API and Google OAuth configured; guest/free/XRV/XLV verified from browser. No Clubs'Night changes.
2. Confirm paid entitlement via owner-approved QA grant, never fake a payment. Validate save/publish/rename/delete with synthetic QA page and cleanup; only then enable media trial. Keep existing pages intact.
3. Verify actual AI/fallback behavior, with provider off until budget and key are in place. Draft changes require explicit creator selection and never publish automatically.
4. Complete slug lifecycle, moderation and cleanup, fan consent/export, aggregate analytics, controlled device/load QA, custom domain verification and Search Console. Only advertise supported features after acceptance.
5. Payment activation is separately gated; source/demo readiness is not merchant verification or financial authorization.

## Operator access
An active D1 developer role has XLV permanent access and no subscription-based published stage count limit. It is never inferred from a client claim or hardcoded email. The operator panel still requires its separate authenticated session, key and network gate. Global resource quotas and typed schema limits remain enforced; no payment or AI activation is implied.

## Responsive and draft acceptance
Local integrated CI: 48 edge/shared and 9 marketing assertions passed. Navigation state, focus, history and breakpoint fixtures passed at 320, 375, 768, 979, 980, 1024 and 1440 px; actual device rendering remains separately verified. Apartment XRV and DJ XLV private draft round trips passed in DOM fixtures. The draft flag defaults OFF for forks until the schema is migrated. No new AI functionality.
