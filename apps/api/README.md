# apps/api (Phoenix / Elixir)

Belum digenerate (membutuhkan Elixir/Mix di mesin lokal):

```bash
mix phx.new swink_api --no-html --no-assets --binary-id
```

## Konteks yang direncanakan
- `Accounts`: Google OAuth 2.0 / OIDC (`openid email profile`), sesi cookie `HttpOnly; Secure; SameSite=Lax`, tabel `users` & `sessions` (lihat `apps/edge/migrations/0002_auth_plans.sql`).
- `Plans`: penegakan hak paket di server sesuai `packages/blocks/src/plans.ts` (`swink.free`: maks 3 section + watermark wajib; `swink.xrv`: maks 5 section + sampul/BG kustom/domain sendiri; `swink.xlv`: maks 5 section + font, kotak kaca, layout penuh, kuota AI prioritas).
- `Pages`: draft, publish, validasi `packages/blocks/page.schema.json` + cek `Plans` sebelum menulis lewat `EdgeClient`.
- `Assets`: presigned URL R2 lewat API kompatibel S3 (foto profil untuk semua paket; sampul & BG gambar hanya `xrv`/`xlv`).
- `Fans`, `Payments` (QRIS + webhook upgrade paket).
- `AI`: behaviour `Swink.AI.Provider` + endpoint pemandu interaktif (`POST /api/ai/guide`) dengan kuota harian (`ai_usage`) sesuai paket.
- `EdgeClient`: memanggil API internal Worker dengan tanda tangan HMAC.

## Endpoint awal
- `GET /health`
- `GET /api/auth/google` & `GET /api/auth/google/callback` (login & daftar akun Google)
- `GET /api/auth/me` & `POST /api/auth/logout`
- `GET/PUT /api/pages/:id`, `POST /api/pages/:id/publish`
- `POST /api/uploads/presign`
- `POST /api/ai/guide`, `POST /api/ai/bio`, `POST /api/ai/page`

Aturan: lihat `/AGENTS.md`. Phoenix tidak boleh membaca atau menulis D1 secara langsung.
