# Swink (initial repository name: Tautin)

Platform link-in-bio Indonesia untuk DJ, developer, YouTube, TikTok/Instagram,
gaming, dan apartment. Halaman kreator berupa dokumen JSON dengan blok bertipe
yang dirender di edge.

## Status dan struktur

- `apps/web`: situs pemasaran statis, preview dan Studio TypeScript.
- `apps/edge`: Cloudflare Worker, D1, R2, halaman publik, cache dan cron.
- `apps/api`: API Elixir/Bandit, Google OAuth, editor dan orchestration.
- `packages/blocks`: skema dan renderer bersama.
- `docs`: keputusan, arsitektur, roadmap dan [phase 1](docs/PHASE1.md).
- `prototype`: acuan historis tampilan, bukan aplikasi produksi.

Phase 1 is a source candidate; deployment and payment readiness are separate
release gates. See docs/PHASE1.md for current plan rules and acceptance tests.

## Local development

Read `AGENTS.md` and `docs/DECISIONS.md`. Use Node 22 and Elixir 1.17.3 / OTP
27.1.2 to match CI/deployment.

```sh
npm ci
npm run ci
cd apps/api
mix deps.get
mix test
```

For a fork, provision your own D1 and R2 services, OAuth client, DNS, API and
internal HMAC secret. Populate only local environment files and secret stores;
never copy the official deployment's secrets or QR payment configuration.
The repository currently lacks an explicit license; confirm licensing with the
maintainer before relying on redistribution/reuse rights.
