# Keputusan

Status: OPEN berarti belum diputuskan manusia. Agent tidak boleh menebak.

- D-01 (DECIDED) Sumber data: D1 lewat API internal Worker (HTTPS + HMAC).
- D-02 (DECIDED) Format alamat kanonik: path (`https://swink.my.id/{username}`). Domain sendiri kreator memakai domain kustom tersebut sebagai kanonik.
- D-03 (DECIDED) Default indeks mesin pencari untuk halaman kreator: mati (`noindex`) sampai kreator mengaktifkan saat onboarding.
- D-04 (OPEN) Penyedia pembayaran QRIS dan struktur biaya. Verifikasi syarat dan tarif langsung ke penyedia.
- D-05 (DECIDED) Penyedia model AI gratis selamanya: antarmuka `Swink.AI.Provider` memakai model free-tier (Gemini Flash free tier / OpenRouter `:free` atau self-hosted open-weights seperti Ollama) dengan fallback otomatis ke Guided Rule-Based Engine lokal agar 0 biaya dan selalu tersedia.
- D-06 (DECIDED, updated 2027-01-02) Entitlements: `swink.free` may manually publish one 3-screen link-in-bio with mandatory watermark; basic templates only, zero media upload and zero external AI Builder access (FREE_EDITOR_ENABLED must explicitly be true); `swink.xrv` permits up to 7 screens, 1 published stage, 25 displayed photos, 5 MB total media, basic paid design controls and two landing block types; `swink.xlv` permits up to 10 screens, 5 published stages, 50 displayed photos per page, 15 MB total media, advanced design controls and all five landing block types. Current promo prices Rp29,000 and Rp59,000 per 30 days. Existing published pages remain intact; account authority comes from verified identity and D1. See PHASE1.md. A separate phase expands DJ/Apartment media allowance to 50/100 MB; not active in phase 1.
- D-07 (DECIDED) Kebijakan moderasi konten: validasi tipe/ukuran gambar di server (maks 5 MB), status pending/moderasi sebelum publikasi gambar, dan jalur pelaporan penyalahgunaan di halaman publik.
- D-08 (DECIDED) Domain induk dan nama merek final: Swink (`https://swink.my.id`).
- D-09 (OPEN) Kepatuhan UU Pelindungan Data Pribadi untuk data fans. Konsultasikan dengan ahli hukum.
- D-10 (DECIDED) Tanpa penghitung pengikut aktif. Statistik klik harian saja.
- D-11 (DECIDED) Tailwind hanya lewat build statis di produksi, bukan CDN.

Free manual editor rollout: deploy and verify the Elixir API and Worker together with `FREE_EDITOR_ENABLED=false`. Enable the flag only after both revisions pass checks, then verify one disposable Free publication with 3 screens, watermark, and rejected premium/AI/media requests. Turn the flag back off if needed (existing public pages are not deleted). No new service, payment, API inference, or media quota is enabled.
