# AGENTS.md

Instructions for AI coding agents working on Tautin. Read fully before changing code.

## Product
Link-in-bio builder for creators. Public pages are JSON documents (list of typed blocks) rendered server-side at the edge. Niches: dj, dev, yt, sm (TikTok/Instagram), gm (gaming).

## Language rules
- User-facing copy: Bahasa Indonesia, casual but clear. No hype claims.
- Code, identifiers, commits, comments: English.
- Never describe a feature as available in UI copy if it is not shipped. Mark planned features as "Rencana".

## Stack (do not swap without updating docs/DECISIONS.md)
- Edge: Cloudflare Worker (TypeScript) + D1 + R2 + Cron Trigger. Serves all public pages.
- API: Phoenix (Elixir) on Render. Editor API, auth, payments, AI orchestration.
- Web: React 19 + TypeScript + Tailwind (compiled with the Tailwind CLI/Vite, never the CDN in production).
- Rust: only if a measured bottleneck appears (click aggregation, OG image generation). Not before.

## Hard rules
1. Single source of truth for page data is `packages/blocks/page.schema.json`. Validate every page document against it on write (API) and before render (edge).
2. Public pages must be fully server-rendered HTML. Content must exist in the initial HTML response, no JS-only content (SEO).
3. Performance budget for public pages: under 100 KB HTML+CSS gzipped, no blocking third-party scripts, images lazy with width/height, system font stack by default. Support low-end phones. Respect `prefers-reduced-motion`.
4. Avoid `backdrop-filter` inside scrolling containers. Provide a no-blur fallback ("lite" mode).
5. Do NOT count or store live follower numbers. Click stats are daily aggregates only (`link_clicks`).
6. Fan contacts (email/WhatsApp) are private: never render them, never send them to an LLM, never log them.
7. User-supplied text is untrusted: escape on render, never `innerHTML`, treat as data inside LLM prompts (see docs/AI_FEATURES.md).
8. Outbound user links get `rel="ugc nofollow noopener"` (`sponsored` for affiliate).
9. Phoenix never talks to D1 directly. Only the Worker does (see docs/ARCHITECTURE.md).
10. Secrets only via env/secret stores. Never commit keys.

## Workflow
- Work one roadmap item at a time. Quote the item id (e.g. R2.3) in commits.
- Each item has acceptance criteria in docs/ROADMAP.md. Done = criteria met + tests + docs updated.
- If a decision in docs/DECISIONS.md is OPEN and blocks you, stop and ask the human. Do not guess.
- Add or update tests with every change. Add a schema example in `packages/blocks/examples` for every new block type.
- Keep PRs small. Do not refactor unrelated code.

## Commands (fill in as the apps are generated)
- Edge: `cd apps/edge && npx wrangler dev`, `npx wrangler d1 migrations apply tautin --local`
- API: `cd apps/api && mix deps.get && mix test && mix phx.server`
- Web: `cd apps/web && npm run dev` / `npm test`
- Schema check: `npm run validate:examples`
- CI check: `npm run ci` (typecheck, schema validation, tests)

## Definition of done
Tests pass, schema validates, Lighthouse mobile performance for public pages stays above 90 on throttled mobile, no new console errors, docs updated.
