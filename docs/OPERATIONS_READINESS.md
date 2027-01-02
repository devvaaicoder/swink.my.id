# Swink production readiness

## Release preflight
- The Elixir deployment must return HTTP 200 and `free_publish_contract: 1` at its existing /health endpoint before enabling Free publication on the Worker. This marker represents API contract support, not public availability.
- Verify the exact Worker deployment revision and the public `/api/drafts/_capabilities` response. Preserve existing D1/R2 bindings, secrets, custom routes and dashboard flags. Never turn QRIS, streamed media or external AI on implicitly.
- Keep `FREE_EDITOR_ENABLED=false` until the API and Worker are compatible. Keep prior Worker version available for rollback. Back up state before any database migration; Free support itself needs no migration.
- Run CI for the exact commit, including the Elixir job. Docker builds now consume the checked-in mix.lock; Mint 1.12.2 fixes GHSA-342q-p7p7-qqcm.

## Operation gates
- Auth: Google verified email/sub, signed HMAC-SHA256 session, active D1 user; page ownership by D1 user ID. Never use a public slug or supplied user ID as authorization. Verify Free, XRV, XLV using dedicated test accounts and isolated data.
- Studio: create draft, edit, preview, save, publish, reopen, verify public watermark, change slug/route, reject cross-account and cross-plan writes. Test mobile and desktop. Verify no media or inference call for Free.
- Payments: QRIS is static/manual and stays disabled until owner confirms actual merchant/payment procedure. Use sandbox fixtures for approve/reject, duplicate payment and expiry. No live payment or balance mutation in readiness tests.
- Custom domains: Cloudflare provider hostname quota is unavailable at 2027-01-02 check. New activation fails closed; CNAME alone is not proof of account ownership or TLS readiness. Implement one-time account/page-bound ownership challenge and verify provider hostname + certificate status before re-enabling. Existing approved active mappings remain readable. Hosted path and wildcard subdomain are available.
- Observability: manual, bounded health check; reuse existing cron, no new paid tools or extra polling. Record separation of source CI, production deployments, and device checks.
