# Roadmap Tautin

Kerjakan berurutan. Setiap item punya kriteria selesai. Status awal: semua belum dikerjakan kecuali prototipe visual.

## Fase 0: Fondasi
- [x] R0.1 Inisialisasi monorepo, CI (lint, test, typecheck). Selesai jika CI hijau di PR kosong.
- [x] R0.2 Finalisasi `packages/blocks/page.schema.json` dan tipe TypeScript turunannya. Selesai jika semua contoh di `examples/` lolos validasi.
- [x] R0.3 Skrip `validate:examples` (ajv). Selesai jika gagal saat contoh melanggar skema.
- [x] R0.4 Selesaikan keputusan OPEN di `docs/DECISIONS.md` untuk fase 1 sampai 3.

## Fase 1: Situs pemasaran (SSR/SSG, SEO)
- [x] R1.1 Pecah prototipe jadi halaman nyata: `/`, `/template`, `/template/{niche}`, `/fitur`, `/artikel`, `/harga`, `/daftar`. Selesai jika tiap URL menjawab 200 dengan konten di HTML awal.
- [x] R1.2 Ganti Tailwind CDN dengan build statis. Host font sendiri atau pakai font sistem.
- [x] R1.3 Meta lengkap per halaman (title, description, canonical, Open Graph), `robots.txt`, `sitemap.xml` pemasaran. Lihat `docs/SEO.md`.
- [x] R1.4 Hapus semua catatan internal dari UI publik (arsitektur, nama vendor). Selesai jika tidak ada kata R2, D1, Cloudflare, Elixir di teks publik.
- [x] R1.5 Pertahankan mode hemat dan render bertahap untuk HP lemah (uji Lighthouse mobile di perangkat/deploy saat rilis).

## Fase 2: Akun dan editor
- R2.1 Auth di Phoenix (email magic link atau OAuth). Sesi aman, rate limit.
- R2.2 Editor React: profil, daftar blok, urutkan, tambah, hapus, pratinjau langsung. Mengikuti skema blok.
- R2.3 Simpan draft dan publish. Publish memvalidasi skema lalu menulis lewat API internal Worker.
- R2.4 Validasi username (3 sampai 24 karakter, a-z 0-9 dan tanda hubung, daftar terlarang), ketersediaan dicek di server.
- R2.5 Perubahan username membuat entri di `slug_aliases` dan redirect 301.

## Fase 3: Gambar (R2)
- R3.1 Endpoint presigned upload (maks 5 MB, tipe gambar saja) dari Phoenix. Klien mengunggah langsung ke R2.
- R3.2 Pengecilan di klien (WebP, avatar 512 px, sampul 1200 px) seperti prototipe. Simpan lebar, tinggi, alt di tabel `assets`.
- R3.3 Pembersihan: hapus objek R2 yatim lewat cron mingguan.
- R3.4 Pemeriksaan konten gambar (moderasi) sebelum tampil publik. Lihat DECISIONS.

## Fase 4: Halaman publik di edge
- [x] R4.1 Renderer HTML bersama (fungsi murni, dipakai edge dan pratinjau editor). Tanpa JS wajib.
- R4.2 Worker melayani `/{slug}` dari D1 dengan cache edge, header `x-robots-tag: noindex` bila tidak diindeks.
- R4.3 404 sungguhan untuk slug tak ada, 410 untuk akun terhapus, 301 untuk alias.
- R4.4 Sitemap kreator bershard (10.000 URL per berkas) dan sitemap index. Lihat `docs/SEO.md`.
- [x] R4.5 Data terstruktur JSON-LD (ProfilePage, Event untuk gig).
- R4.6 Cron Trigger: health ping ke API, pemanasan cache sitemap.

## Fase 5: Template per niche
- R5.1 Tiga preset tema per niche (gelap, terang, berwarna) sebagai data, bukan kode.
- R5.2 Blok khusus niche: gig-schedule, mixtape, repo, code-snippet, live-schedule, video, media-kit, donate, signup.
- R5.3 Template DJ scrollytelling (CSS-only atau JS ringan, mematuhi aturan performa).
- R5.4 Pemilih template di editor dengan pratinjau.

## Fase 6: Fans dan pemasukan
- R6.1 Blok signup: simpan kontak fans privat, bisa diekspor kreator. Perhatikan UU PDP.
- R6.2 Tip dan request lagu via QRIS lewat penyedia pembayaran (OPEN di DECISIONS).
- R6.3 Statistik klik harian per tautan (`link_clicks`), tanpa pelacakan lintas situs.

## Fase 7: Asisten AI
Detail desain di `docs/AI_FEATURES.md`.
- R7.1 Antarmuka `LLMProvider` di Phoenix dan satu adaptor.
- R7.2 Penulis bio: 3 varian di bawah 155 karakter dari niche dan kata kunci pengguna.
- R7.3 Generator halaman: niche + brief singkat menghasilkan dokumen halaman yang lolos skema, selalu sebagai draft.
- R7.4 Saran alt text gambar dan meta description.
- R7.5 Batas pemakaian per pengguna, anggaran biaya, log tanpa data pribadi.
- R7.6 Evaluasi: set uji brief per niche, ukur tingkat lolos skema dan penilaian manual.

## Fase 8: Domain sendiri (fitur berbayar)
- R8.1: Path kanonik dan subdomain langsung untuk nama DNS-safe, tanpa alokasi hostname tambahan; semua paket mengikuti entitlement yang sama. Pemetaan domain eksternal XRV/XLV tetap OFF sampai verifikasi kepemilikan, TLS, dan kuota provider tersedia. Pengalihan HTTPS yang dikelola pemilik domain adalah alternatif (bukan pemetaan langsung).
- R8.2 Canonical mengikuti keputusan di DECISIONS.
- R8.3 Penagihan paket berbayar.

## Fase 9: Peluncuran
- R9.1 Uji beban halaman publik dan sitemap.
- R9.2 Kebijakan privasi (`/privasi`), ketentuan layanan (`/ketentuan`), jalur pelaporan penyalahgunaan (`/lapor` + tautan di footer publik) — **selesai (halaman statis + form lokal; endpoint moderasi server menyusul di API)**.
- R9.3 Impor dari Linktree (tempel baris/URL di Studio + parser `TautinApi.LinktreeImporter` — **draft lokal aktif; fetch URL live menyusul saat Phoenix berjalan**).
- R9.4 Daftarkan di Search Console, siapkan pemantauan.
