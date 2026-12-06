# Keputusan

Status: OPEN berarti belum diputuskan manusia. Agent tidak boleh menebak.

- D-01 (DECIDED) Sumber data: D1 lewat API internal Worker (HTTPS + HMAC).
- D-02 (DECIDED) Format alamat kanonik: path (`https://swink.my.id/{username}`). Domain sendiri kreator memakai domain kustom tersebut sebagai kanonik.
- D-03 (DECIDED) Default indeks mesin pencari untuk halaman kreator: mati (`noindex`) sampai kreator mengaktifkan saat onboarding.
- D-04 (OPEN) Penyedia pembayaran QRIS dan struktur biaya. Verifikasi syarat dan tarif langsung ke penyedia.
- D-05 (DECIDED) Penyedia model AI gratis selamanya: antarmuka `Swink.AI.Provider` memakai model free-tier (Gemini Flash free tier / OpenRouter `:free` atau self-hosted open-weights seperti Ollama) dengan fallback otomatis ke Guided Rule-Based Engine lokal agar 0 biaya dan selalu tersedia.
- D-06 (DECIDED) Paket dan batas fitur: `swink.free` (maks 3 layar: Profil+Links, Body Bento permanen, Niche/Projects + Footer Basic fixed; 3 Basic Footer + branding terang-terangan + floating watermark; routing gratis `swink.my.id/nama` & `nama.swink.my.id`), `swink.xrv` (maks 6+1 layar [7 layar penuh]: 6 section konten + 1 Footer dari 7 template dengan branding halus, tanpa watermark; sampul atas modern ala TikTok; background custom R2 gambar / D1 kanvas kode; domain sendiri), `swink.xlv` (maks 9+1 layar [10 layar penuh]: 9 section konten + 1 Footer; semua fitur `swink.xrv` + ubah font, kotak pembungkus glassmorphism, radius sudut, kendali komponen tanpa batas, hingga 5 panggung per akun, analitik per layar + CSV, prioritas AI & QRIS, akses awal template baru). Nominal harga final ditetapkan menjelang rilis.
- D-07 (DECIDED) Kebijakan moderasi konten: validasi tipe/ukuran gambar di server (maks 5 MB), status pending/moderasi sebelum publikasi gambar, dan jalur pelaporan penyalahgunaan di halaman publik.
- D-08 (DECIDED) Domain induk dan nama merek final: Swink (`https://swink.my.id`).
- D-09 (OPEN) Kepatuhan UU Pelindungan Data Pribadi untuk data fans. Konsultasikan dengan ahli hukum.
- D-10 (DECIDED) Tanpa penghitung pengikut aktif. Statistik klik harian saja.
- D-11 (DECIDED) Tailwind hanya lewat build statis di produksi, bukan CDN.
