# Swink phase 2 — fresh niche templates and richer media

Owner confirmed on 2026-12-28, after the phase 1 local candidate.
Keep all previous themes. New themes are distinct layouts, not just recolors.

## User experience

- Free remains read-only demo: three NEW visual layouts and 7/10-screen
  premium previews, no upload, paid editor, export of account drafts or
  official publication.
- XRV receives five new one-tap templates with up to seven editable screens.
- XLV receives five new one-tap templates with up to ten editable screens.
- New canvas families include pastel, clay, matte, abstract, and doodle;
  preserve the existing palette and presets as options. Keep light glass and
  configurable section/button borders. Mobile-first two-column layouts
  collapse to one column when needed.
- DJ receives five specialized section designs. A disc/tape label can use a
  PNG logo with transparency. Motion is decorative and must honor reduced
  motion and lite mode. Audio is user-play only; no unsolicited sound.
- Apartment / property pages gain purpose-built photo/video, brochures,
  amenities and booking information rather than generic cards.
- Preview and published output must agree. One-tap presets fill meaningful
  starter fields; a creator edits their own content, not arbitrary raw code.

## Storage contract

| Item | Ordinary niches | DJ / Apartment |
| --- | --- | --- |
| XRV account total | 5 MB | 50 MB |
| XLV account total | 15 MB | 100 MB |
| Free | no uploads | no uploads |
| Photos displayed per page | XRV 25 / XLV 50 | XRV 25 / XLV 50 |
| Image input | max 3 MB, compress eligible images | max 3 MB, compress eligible images |
| PNG logo | only permitted validated PNG, preserve transparency | same |
| Audio, video, PDF | not hosted; trusted links/embeds | allowed inside aggregate cap |

Special allowance is not a per-page multiplier: ordinary bytes must still
remain within the ordinary account cap, and all eligible stored bytes share
the special account cap. Single file cannot exceed remaining quota or its
type-specific limit. Video target maximum is 100 MB, but an XRV account
cannot store a 100 MB file. Avoid file buffering/base64 for large media.
Use scoped pending uploads, verified type signatures, exact server counts,
atomic reservations, ownership and scope checks on publish, safe media
serving and byte ranges, and explicit deletion only when unreferenced.
Use creator-owned or authorized uploads; do not download third-party music
or video, and preserve provider terms for embeds. PDF download should be
served with a safe attachment disposition, never executable HTML.

Global upload budget must fit real account-wide R2 usage, including
Clubs’Night. Do not assume a dedicated 10 GB quota for Swink. Before
production activation, measure bucket totals, impose an account/project
guardrail and test rejection/rollback without deleting customer content.
100 XLV accounts each holding 100 MB would consume around 10 GB alone.

## Release evidence

- 13 new template choices (3 demo Free, 5 XRV, 5 XLV), five dedicated DJ
  sections, six niches usable; legacy templates still work.
- Paid user can upload supported synthetic files within quota and publish
  valid references. Free/expired/foreign/wrong-niche/oversized input denied.
- Media reads authorize only published references, support bounded ranges,
  and do not expose pending files or private payment proof.
- New additive migration verified on isolated fixtures, phase 1 race and
  entitlement tests remain green.
- Real devices, provider embeds, storage budget, deployment and merchant
  activation remain distinct readiness gates.

### Trial deployment gate

The public source and trial build intentionally omit the payment merchant identity and QR image. The payment create route requires an explicit verified runtime enable flag. Merchant configuration must be delivered out of band only after owner verification; no real payment is required during QA.
