# Tautin

Platform link-in-bio dengan template khusus niche (DJ, developer, YouTube, TikTok/Instagram, gaming).
Halaman kreator dibuat dari daftar blok (JSON), dirender cepat di edge, dan bisa dibantu AI.

**Status:** prototipe tampilan sudah ada di `prototype/tautin-site.html`. Backend, akun, pembayaran, dan AI belum dibangun.

## Mulai dari mana
1. Baca `AGENTS.md` (aturan kerja untuk agent) dan `docs/ROADMAP.md` (urutan pengerjaan).
2. Selesaikan item di `docs/DECISIONS.md` yang berstatus OPEN sebelum fase terkait.
3. Kerjakan roadmap fase demi fase. Jangan melompat.

## Struktur
- `apps/edge` : Cloudflare Worker. Melayani halaman publik, sitemap, robots, cron.
- `apps/api` : Phoenix (Elixir). Auth, editor API, upload, pembayaran, AI. Belum digenerate (lihat README di dalamnya).
- `apps/web` : React 19 + TypeScript. Editor kreator dan situs pemasaran. Belum digenerate.
- `packages/blocks` : skema JSON halaman dan blok (sumber kebenaran data).
- `docs` : roadmap, arsitektur, keputusan, SEO, desain fitur AI.
- `prototype` : prototipe HTML statis sebagai acuan visual.

## Catatan jujur tentang isi repo ini
Ini kerangka dan dokumentasi, bukan aplikasi yang sudah jalan. Kode di `apps/edge` ditulis tanpa dijalankan dan harus diuji dengan `wrangler dev`. Aplikasi Phoenix dan React harus dibuat dengan generator resminya di laptop.
