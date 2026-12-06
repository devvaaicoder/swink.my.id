# SEO (ringkasan untuk implementasi)

## URL
Pemasaran (diindeks): `/`, `/template`, `/template/{dj|developer|youtube|tiktok-instagram|gaming}`, `/fitur`, `/artikel`, `/harga`, `/blog`.
Aplikasi (noindex, jangan di-Disallow): `/studio`, `/daftar`, `/masuk`, `/pengaturan`.
Kreator: `/{username}`.

## Sitemap
- `/sitemap.xml` sebagai indeks, `/sitemap-marketing.xml`, `/sitemap-kreator-{n}.xml` (10.000 URL per berkas, batas resmi 50.000 URL atau 50 MB).
- Hanya URL 200, indexable, kanonik. `lastmod` hanya jika konten benar-benar berubah. Abaikan `priority` dan `changefreq`.
- Dibuat Worker dari D1 (`is_indexable=1`), di-cache, dihangatkan cron. Kirim lewat Search Console dan baris `Sitemap:` di robots.txt.

## Syarat halaman kreator masuk sitemap
Kreator memilih tampil di mesin pencari, nama + bio minimal 40 karakter + foto profil + minimal 1 tautan aktif, username tidak terlarang, akun tidak ditandai spam.

## Penanganan status
Slug tak ada: 404 sungguhan. Akun dihapus: 410. Username berganti: 301 lewat `slug_aliases`.

## Pemetaan input ke SEO
nama -> h1/title; bio -> meta description (maks 155); niche -> kategori dan tautan internal; username -> URL; foto profil -> og:image dan Person.image; sampul -> og:image (1200x630); tautan -> anchor dengan rel ugc nofollow; gig -> Event JSON-LD; toggle indeks -> noindex dan sitemap.

## Audit rutin
Mingguan: Search Console (liputan, soft 404). Bulanan: Core Web Vitals pada HP kelas menengah ke bawah. Setiap rilis template: uji Rich Results.
