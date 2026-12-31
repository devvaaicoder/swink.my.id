# Swink phase 1 — product and release contract

Owner decision, 2026-12-28. The official Swink deployment is a hosted
link-in-bio builder with niche-specific landing pages, not a general-purpose
hosting service. A fork is a separate self-hosted deployment; access to source
code never grants publishing access to the official service.

## Plan boundaries

| Capability | Free | XRV | XLV |
| --- | --- | --- | --- |
| Read-only marketing demo | 7- and 10-screen examples | yes | yes |
| Publish to official Swink | no | yes while active | yes while active |
| Screens in an editable page | none | 7 (6 + footer) | 10 (9 + footer) |
| Published stages per account | 0 new | 1 | 5 |
| Photos displayed per landing page | demo fixtures only | 25 | 50 |
| Total uploaded media per account | 0 | 5 MB | 15 MB |
| Price per 30 days (current promo) | free demo | Rp29,000 | Rp59,000 |

A preview plan is not an account entitlement. Unauthenticated and Free visitors
can view fixed, synthetic marketing previews with no credential, media upload,
export of private drafts, database write, or official publish operation.
Old published pages are not silently deleted by this change; their effective
plan must be evaluated without granting new paid operations. The application
must fail closed if the effective plan cannot be established.

A paid account is identified by verified identity and an authoritative D1
record, not a browser query parameter, local storage, or stale session claim.
Billing must not self-activate in the production sandbox path. A manual QRIS
proof is pending until a trusted operator reconciles the actual receipt; approval
is exactly-once, recorded, and tied to the purchaser. The existing payment
recipient and production configuration require separate owner verification.
Do not test with real money or approve a real order during QA.

## Content and appearance

All six existing niches remain: DJ (gig/mixtape), Developer (repositories/code),
YouTube (videos/channel), TikTok/Instagram (social/affiliate), Gaming
(schedule/community), Apartment (unit/facilities/duration/booking).
The wizard is staged: choose niche, identity, socials, niche content, preview,
publish. Use the shared page-document renderer for actual preview and publishing;
marketing examples are not mutable account drafts.

Keep existing Swink colors, canvases, design tokens, fonts, and button visual
language. Use lightweight glass, reduced-motion/lite fallbacks, consistent SVG
icons, border presets and bounded numeric/color design tokens. Support link grids
(two columns) and a single-column fallback on narrow screens. Instagram,
X, TikTok, LINE, WeChat, WhatsApp, Threads, YouTube and custom HTTPS links must
have accurate platform rules; a username that cannot map to an official link
should be shown as an ID or require a valid user-supplied URL. Do not invent URLs.
Video blocks support approved provider embeds (TikTok/YouTube only initially),
muted best-effort autoplay and a visible open-original fallback. Do not download
or rehost third-party videos; the provider/browser controls autoplay and
availability. No arbitrary embed HTML, javascript URLs or raw CSS.

## Storage and quota

Use one shared Swink D1 database for verified account/plan/slug/document/asset
metadata and one R2 bucket for user uploads. D1 never stores binary images.
Compress images to WebP where supported, verify content and ownership at the
server, reserve bytes atomically, and release failed reservations. Count photos
displayed in the serialized document as well as stored media. Keep draft assets
private until the intended publication path authorizes them. Do not silently
delete older assets referenced by a published page. The account-wide R2 allowance
is shared with other projects; measure actual usage before any production media
rollout. Set conservative quotas and avoid unnecessary reads/writes.

## Fork and self-hosting

The repository is public, but no explicit license currently appears in its
tracked files; the owner must choose a license before describing reuse rights as
an open-source license. Fork operators provision their own Worker, D1 database,
R2 bucket, OAuth application, Elixir API, domains and secrets. The official
deployment uses swink.my.id, swink-ai.my.id, and swink-xrvlv.my.id; a fork
must replace those tenant-specific values and use its own verified payment
recipient. Never reuse the official account's credentials, payment QR, or
internal HMAC secret. DNS wildcard points to the fork's own Worker, and
custom-domain verification requires ownership and a TLS-capable routing setup.

## Release checklist

- Fresh checkout builds and existing CI plus new test cases pass.
- Guest/Free/expired account cannot publish, upload, or enter paid editor by
  changing browser state; test server routes directly with synthetic identity.
- XRV/XLV enforce niche document schema, section and stage limits, media ownership,
  count and bytes, and premium-block entitlement in both server layers.
- Duplicate/rejected/mismatched payment reviews do not activate or extend
  access; actual money is never sent in local tests.
- 3/7/10 read-only demos render exact, distinct screens for all six niches without writes or real uploads. The hero and three-device spotlight select screen count independently of device; `/preview/{niche}` is the 7-screen renderer sample and `/preview/{niche}/3` and `/preview/{niche}/10` are its tier-sized samples. Both paid-size samples remain accessible to Free visitors without granting editor or publication access.
- Preview/public render match; embeds only trusted provider hosts and muted
  graceful fallback; CSS and icons responsive and accessible.
- Production runtime endpoints, OAuth, merchant identity, migrations, and
  storage usage are verified separately before rollout or live payments.
