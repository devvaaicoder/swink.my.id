# Arsitektur

## Prinsip
Halaman publik harus cepat dan tetap tampil walau server Phoenix sedang tidur. Karena itu halaman publik dilayani sepenuhnya oleh Worker dari D1 dan cache edge. Phoenix hanya dipakai untuk editor, auth, pembayaran, dan AI.

## Aliran
```
Pengunjung -> Cloudflare Edge (Worker + cache) -> D1 (halaman) / R2 (gambar)
Kreator    -> Web editor (React) -> Phoenix API -> Worker internal API -> D1
Upload     -> Phoenix membuat presigned URL -> browser upload langsung ke R2
Cron       -> Worker terjadwal -> ping /health Phoenix, pemanasan cache sitemap
```

## Keputusan penting
- **Hanya Worker yang menyentuh D1.** D1 paling nyaman lewat binding Worker. Dari luar Cloudflare hanya lewat REST API yang lebih lambat dan berbatas. Phoenix memanggil API internal Worker (HTTPS, tanda tangan HMAC) untuk menulis halaman. Alternatif: Postgres di Render sebagai sumber data dan Worker membaca salinan. Lihat DECISIONS D-01.
- **Satu skema dokumen halaman.** Disimpan sebagai JSON di kolom `pages.doc`, divalidasi terhadap `packages/blocks/page.schema.json`.
- **Renderer murni.** `render(doc) -> HTML string` dipakai Worker dan pratinjau editor agar hasilnya identik.
- **Gambar & background kustom.** Unggah gambar profil, sampul, dan background langsung ke R2 lewat presigned URL. Metadata di tabel `assets`. Background berbasis kanvas kode (preset/parameter) disimpan di dokumen JSON pada D1. Sajikan gambar lewat domain terpisah dengan cache panjang.
- **Cron keep-alive.** Cron Trigger memanggil `/health` Phoenix tiap 10 menit bila memakai paket Render gratis yang tidur. Itu siasat sementara. Cek ketentuan layanan Render, dan pindah ke paket berbayar saat ada pengguna nyata.

## Alamat halaman
- Kanonik default: `tautin.id/{username}` (path). Satu domain, tanpa DNS per pengguna.
- `nama.tautin.id`: satu record wildcard ke Worker, redirect ke kanonik.
- Domain sendiri: Cloudflare for SaaS (hostname kustom), fitur berbayar. Cek kuota dan harga terbaru di dokumentasi Cloudflare sebelum menetapkan paket.

## Realtime (opsional, bukan fase awal)
Phoenix Channels cocok untuk antrean request lagu atau countdown live. Bukan untuk menghitung pengikut aktif.

## Keamanan
CSP ketat di halaman publik, escape semua teks pengguna, rate limit unggah dan AI, validasi MIME di server, batas ukuran 5 MB, moderasi sebelum gambar tampil publik.
