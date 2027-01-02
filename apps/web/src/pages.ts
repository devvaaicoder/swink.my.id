import {
  FEATURES,
  NICHES,
  NicheInfo,
  PLANS,
  PlanInfo,
  effectivePrice,
  formatIdr,
  promoActive
} from "./data.js";
import { iconSvg } from "./icons.js";
import { escapeHtml, PageMeta } from "./layout.js";
import { renderStageCanvas } from "./templates.js";
import { renderClassicHero, renderDevicePreview, renderStudioClassicTemplates } from "./editorial.js";

function nicheTabs(activeSlug: string, interactive = false, fullPreview = false): string {
  return `<div class="tabs" role="${interactive ? "tablist" : "navigation"}" aria-label="Pilih template niche">${NICHES.map((n) =>
    interactive
      ? `<button type="button" role="tab" aria-selected="${n.slug === activeSlug}" class="${n.slug === activeSlug ? "on" : ""}" style="--c1:${n.c1};--c2:${n.c2}" data-stage-tab="${n.key}" data-slug="${n.slug}">${iconSvg(({dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"} as const)[n.key])} ${escapeHtml(n.name)}</button>`
      : `<a class="${n.slug === activeSlug ? "on" : ""}" style="--c1:${n.c1};--c2:${n.c2}" href="${fullPreview?"/preview/"+n.key:"/template/"+n.slug}">${iconSvg(({dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"} as const)[n.key])} ${escapeHtml(n.name)}</a>`
  ).join("")}</div>`;
}

function homePage(): PageMeta {
  const dj = NICHES[0]!;
  const blockPills = [
    "gig-schedule",
    "mixtape",
    "repo",
    "code-snippet",
    "video",
    "live-schedule",
    "donate",
    "signup",
    "media-kit",
    "links"
  ]
    .map(
      (b, i) =>
        `<button type="button" class="blk-pill${i === 0 ? " on" : ""}" data-blk="${b}">${b}</button>`
    )
    .join("");

  return {
    path: "/",
    title: "Panggung kreator berbasis blok, bukan sekadar link di bio",
    description: "Swink adalah pembuat halaman link-in-bio khusus niche untuk kreator Indonesia: 6 panggung interaktif, 10 blok terstruktur, dan render ringan di browser IG/TikTok.",
    activeNav: "/",
    body: `${renderClassicHero()}

<section id="story-evolusi" class="sm-story" data-story-sec data-sm="story1">
  <span class="eyebrow">${iconSvg("video")} 01 / Cerita Swink</span>
  <h2>Dari daftar link seragam ke <span class="grad-text">6 panggung niche.</span></h2>
  <p class="sub">Ikuti perubahan panggung saat kamu menggulir. Pilih langkah untuk melihat ceritanya kembali.</p>
  <div class="sm-layout">
    <div class="sm-visual">
      <div class="sm-stage">
        <img class="sm-frame on" src="/assets/story1-f1.svg" alt="Frame 1: Daftar link datar seragam" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story1-f2.svg" alt="Frame 2: Transformasi ke blok modular neon glass" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story1-f3.svg" alt="Frame 3: Kreator dari beragam niche" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story1-f4.svg" alt="Frame 4: Panggung kreator utuh siap tayang" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="sm-steps">
      <article class="sm-step on" style="--sc:#ff3e8a" data-sm-step="0" role="button" tabindex="0" aria-pressed="true"><b>01 · Masalah link-in-bio lama</b><p>Daftar tombol polos membuat DJ, developer, dan gamer terlihat identik. Fans klik sekali lalu langsung pergi.</p></article>
      <article class="sm-step" style="--sc:#8b5cf6" data-sm-step="1" role="button" tabindex="0" aria-pressed="false"><b>02 · Pecah jadi blok terstruktur</b><p>Swink memecah halaman jadi blok nyata: jadwal gig, repo kode, video unggulan, lookbook afiliasi, dan countdown live.</p></article>
      <article class="sm-step" style="--sc:#22d3ee" data-sm-step="2" role="button" tabindex="0" aria-pressed="false"><b>03 · Enam karakter panggung siap pakai</b><p>Pilih mode Layar Penuh yang teatrikal atau Mode Ringkas tanpa kotak agar pas dengan identitas karyamu.</p></article>
      <article class="sm-step" style="--sc:#10b981" data-sm-step="3" role="button" tabindex="0" aria-pressed="false"><b>04 · Satu alamat, siap dibagikan</b><p>Tersedia di <code>swink.my.id/namamu</code> dan subdomain gratis, ringan dibuka langsung dari bio Instagram &amp; TikTok.</p></article>
    </div>
  </div>
</section>

<section id="fondasi" data-story-sec>
  <span class="eyebrow">◆ Fondasi & Anatomi Sistem</span>
  <h2>Dirancang dari skema data, bukan tempelan widget.</h2>
  <p class="sub">Setiap halaman kreator disimpan sebagai satu dokumen JSON tervalidasi. Pratinjau renderer nyata memakai mesin yang sama dengan halaman publik. Hero perangkat menampilkan demo desain multi-layar; gunakan Preview hasil publish untuk memeriksa output renderer.</p>
  <div class="bento-grid">
    <article class="bento-card span-7" style="--c1:#ff3e8a;--c2:#8b5cf6">
      <div class="bento-head">
        <span class="bento-tag">Inspektor 10 Blok</span>
      </div>
      <h3>Ketuk blok untuk melihat struktur aslinya</h3>
      <p>Semua niche dibangun dari 10 tipe blok baku. Tidak ada HTML liar dari pengguna—semua teks di-escape dan tautan keluar divalidasi.</p>
      <div class="blk-pills" id="blkPills">${blockPills}</div>
      <div class="blk-inspector" id="blkInspector">
        <div style="font-size:13px;color:var(--ink)"><b id="blkTitle">gig-schedule</b> · <span id="blkMeta" style="color:var(--mut)">Dipakai DJ / Musisi · otomatis menghasilkan data Event untuk mesin pencari.</span></div>
        <pre id="blkJson">{
  "id": "gigs",
  "type": "gig-schedule",
  "items": [{ "title": "Neon Warehouse", "venue": "Warehouse 9", "city": "Jakarta" }]
}</pre>
      </div>
    </article>

    <article class="bento-card span-5" style="--c1:#22d3ee;--c2:#10b981">
      <div class="bento-head">
        <span class="bento-tag">Anggaran Performa</span>
      </div>
      <h3>Cepat dibuka di HP kelas bawah</h3>
      <p>Pengunjung dari bio Instagram dan TikTok membuka halaman di in-app browser. Swink menjaga bobot tetap ketat.</p>
      <div class="metric-list">
        <div class="metric-row"><b>Bobot halaman publik</b><span>&lt; 100 KB gzip</span></div>
        <div class="metric-row"><b>Skrip pihak ketiga pemblokir</b><span>0 skrip</span></div>
        <div class="metric-row"><b>Resize foto di Studio</b><span>WebP 512 / 1200 px</span></div>
        <div class="metric-row"><b>Mode hemat perangkat kecil</b><span>Tersedia di sidebar</span></div>
      </div>
    </article>

    <article class="bento-card span-5" style="--c1:#f59e0b;--c2:#ff3e8a">
      <div class="bento-head">
        <span class="bento-tag">Kontrol Kreator</span>
        <span class="st">Sebagian Rencana</span>
      </div>
      <h3>Privasi fans & kendali indeks Google</h3>
      <p>Halaman kreator tidak otomatis diindeks mesin pencari sampai kreator mengizinkan. Tautan afiliasi otomatis diberi penanda <code>sponsored</code>, tanpa penghitung pengikut publik, dan kontak fans dirancang bisa diekspor (Rencana).</p>
      <div class="actions" style="margin-top:auto;padding-top:6px">
        <a class="btn o" href="/fitur">Cek status fitur</a>
        <a class="btn o" href="/harga">Lihat rencana paket</a>
      </div>
    </article>

    <article class="bento-card span-7" style="--c1:#8b5cf6;--c2:#22d3ee">
      <div class="bento-head">
        <span class="bento-tag">Navigasi Terarah</span>
      </div>
      <h3>Kamu datang ke sini mau cek apa dulu?</h3>
      <p>Pilih jalur tercepat sesuai tujuanmu agar tidak perlu menebak isi tiap menu.</p>
      <div class="route-grid">
        <a class="route-item" href="/studio">
          <b>${iconSvg("sliders")} Coba rakit halaman</b>
          <span>Ubah nama, bio, aksen warna, alamat, dan uji resize foto WebP.</span>
        </a>
        <a class="route-item" href="/template">
          <b>${iconSvg("layers")} Bandingkan 6 panggung</b>
          <span>Coba interaksi DJ, Developer, YouTube, TikTok/IG, dan Gaming.</span>
        </a>
        <a class="route-item" href="/contoh/dj">
          <b>${iconSvg("globe")} Lihat render halaman publik</b>
          <span>Output murni HTML+CSS + JSON-LD tanpa JavaScript wajib.</span>
        </a>
        <a class="route-item" href="/artikel">
          <b>${iconSvg("book")} Baca perbandingan jujur</b>
          <span>Posisi Swink vs Linktree, Beacons, dan Lynk.id beserta catatan jujur.</span>
        </a>
      </div>
    </article>
  </div>
</section>

<section id="cara-pakai" data-story-sec>
  <span class="eyebrow">${iconSvg("globe")} Cara Penggunaan</span>
  <h2>Alur lengkap mencoba Swink dari awal sampai akhir.</h2>
  <p class="sub">Ikuti empat langkah ini untuk merasakan seluruh alur yang sudah berjalan di situs ini—dari memilih panggung sampai melihat hasil halaman publiknya.</p>
  <div class="guide-grid">
    <div class="step-card" style="--c1:#ff3e8a;--c2:#8b5cf6">
      <span class="step-num">01</span>
      <h3>Pilih karakter panggung</h3>
      <p>Tentukan niche yang paling dekat dengan karyamu (DJ, Developer, YouTube, TikTok/IG, Gaming, atau Apartment) untuk melihat blok khasnya.</p>
      <a href="/template">Buka Panggung Template →</a>
    </div>
    <div class="step-card" style="--c1:#8b5cf6;--c2:#22d3ee">
      <span class="step-num">02</span>
      <h3>Rakit identitas di Studio</h3>
      <p>Isi nama tampilan, bio, pilih warna aksen, cek ketersediaan handle <code>swink.my.id/namamu</code>, dan uji unggah foto WebP.</p>
      <a href="/studio">Buka Studio Editor →</a>
    </div>
    <div class="step-card" style="--c1:#22d3ee;--c2:#10b981">
      <span class="step-num">03</span>
      <h3>Uji halaman publik asli</h3>
      <p>Buka contoh halaman publik yang dirender langsung dari skema JSON (tanpa JS wajib, siap dibuka di browser IG/TikTok).</p>
      <a href="/contoh/dj">Buka Contoh Publik (DJ) →</a>
    </div>
    <div class="step-card" style="--c1:#f59e0b;--c2:#ff3e8a">
      <span class="step-num">04</span>
      <h3>Amankan handle & cek rencana</h3>
      <p>Masuk dengan Google untuk memilih alamat panggungmu. Status pembayaran paket tersedia di halaman Harga; domain pribadi dan tip QRIS kreator masih direncanakan.</p>
      <a href="/daftar">Buka Akses Awal →</a>
    </div>
  </div>
</section>

<section id="story-studio" class="sm-story" data-story-sec data-sm="story2">
  <span class="eyebrow">${iconSvg("sliders")} 02 / Dari konsep ke halaman</span>
  <h2>Impor Linktree, susun kanvas 6×3, <span class="grad-text">bagikan lewat QR</span>.</h2>
  <p class="sub">Dirancang mulus di ponsel maupun desktop—dari tarik daftar link lama sampai cetak stiker QR SVG vektor.</p>
  <div class="sm-layout sm-rev">
    <div class="sm-visual">
      <div class="sm-stage">
        <img class="sm-frame on" src="/assets/story2-f1.svg" alt="Frame 1: Impor Linktree ke Studio desktop dan ponsel" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story2-f2.svg" alt="Frame 2: Drag-and-drop kanvas 6x3 multi-perangkat" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story2-f3.svg" alt="Frame 3: Publikasi domain dan QR Code SVG" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="sm-steps">
      <article class="sm-step on" style="--sc:#10b981" data-sm-step="0" role="button" tabindex="0" aria-pressed="true"><b>01 · Migrasi cepat dari Linktree</b><p>Tempel daftar tautan lamamu langsung di Studio. Semua tombol langsung masuk ke Layar 1 lengkap dengan jadwal tayang.</p></article>
      <article class="sm-step" style="--sc:#ff3e8a" data-sm-step="1" role="button" tabindex="0" aria-pressed="false"><b>02 · Kanvas terkunci 6×3 &amp; geser foto</b><p>Seret urutan kotak, atur rasio lebar/tinggi tanpa takut tata letak rusak, dan geser posisi foto profil/sampul langsung di pratinjau.</p></article>
      <article class="sm-step" style="--sc:#22d3ee" data-sm-step="2" role="button" tabindex="0" aria-pressed="false"><b>03 · Terbit instan + QR SVG tajam</b><p>Salin tautan kanonik, cek pratinjau kartu share WhatsApp/X, dan unduh QR Code SVG untuk poster acara atau overlay stream.</p></article>
    </div>
  </div>
</section>

<section id="stage-live" data-story-sec>
  <span class="eyebrow">${iconSvg("layers")} Uji Interaksi Panggung</span>
  <h2>Jelajahi desain sebelum memilih template.</h2>
  <p class="sub">Pilih niche, lalu ketuk perangkat untuk membawanya ke depan. Geser layar perangkat aktif untuk menjelajahi desain multi-layar. Preview hasil publish tersedia secara terpisah.</p>
  ${nicheTabs("dj", true)}
  <div class="tpl classic-device-pair">
    <div id="liveStageHost">${renderDevicePreview("dj",true)}</div>
    <div>
      <span class="st ok" id="liveStageRole" style="margin:0 0 10px">${escapeHtml(dj.stageRole)}</span>
      <h3 id="liveStageTitle" style="font-size:28px;margin:0 0 8px">${escapeHtml(dj.name)}</h3>
      <p class="sub" id="liveStageDesc" style="margin-bottom:12px">${escapeHtml(dj.description)}</p>
      <p id="liveStageCtx" style="color:var(--ink);font-size:15px;margin:0 0 16px">${escapeHtml(dj.contextNote)}</p>
      <ul id="liveStageList">${dj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
      <div class="actions" style="margin-top:18px">
        <a class="btn" id="liveStageStudio" href="/studio?plan=xrv&niche=dj">${iconSvg("sliders")} Edit Preset di Studio (xrv+)</a>
        <a class="btn o" id="liveStageTpl" href="/template/dj">Buka halaman template</a>
        <a class="btn o" id="liveStagePub" href="/preview/dj">Preview penuh</a>
      </div>
    </div>
  </div>
</section>

<section id="paket-ringkas" data-story-sec>
  <span class="eyebrow">${iconSvg("gem")} Kontras 3 Tier Panggung</span>
  <h2>Dari demo gratis sampai <span class="grad-text">9+1 layar flagship</span>.</h2>
  <p class="sub">Setiap tier dirancang dengan lonjakan ruang dan kebebasan visual yang jelas—langsung bisa diuji bedanya di Studio.</p>
  <div class="plans-grid">${PLANS.map(
    (p) => `<article class="bento-card plan-card${p.featured ? " featured" : ""}" style="--c1:${p.c1};--c2:${p.c2}">
      <div class="bento-head">
        <span class="bento-tag">${escapeHtml(p.screenLabel)}</span>
        <span class="st${p.id === "free" ? " ok" : ""}">${escapeHtml(p.badge)}</span>
      </div>
      <h3>${escapeHtml(p.name)}</h3>
      ${priceBlock(p, new Date())}
      <div class="cap-bar" aria-hidden="true"><i style="width:${Math.round((p.maxSections / 10) * 100)}%"></i></div>
      <p>${escapeHtml(p.tagline)}</p>
      <ul class="plan-list">${p.benefits.slice(0, 4).map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
      <div class="actions" style="margin-top:auto;padding-top:8px">
        <a class="btn${p.featured ? "" : " o"}" href="/studio?plan=${p.id}" style="width:100%;justify-content:center">Coba ${escapeHtml(p.name)}</a>
      </div>
    </article>`
  ).join("")}</div>
</section>

<section id="story-monetisasi" class="sm-story" data-story-sec data-sm="story3">
  <span class="eyebrow">${iconSvg("bolt")} 03 / Miliki panggungmu</span>
  <h2>Siap terima dukungan, <span class="grad-text">cepat &lt; 100 KB</span>, bebas kunci platform.</h2>
  <p class="sub">Tautkan tiket acara dan media kit. Halaman publik ringan; QRIS dan ekspor konfigurasi tetap mengikuti status fitur.</p>
  <div class="sm-layout">
    <div class="sm-visual">
      <div class="sm-stage">
        <img class="sm-frame on" src="/assets/story3-f1.svg" alt="Frame 1: Monetisasi tiket gig, QRIS, dan media kit" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story3-f2.svg" alt="Frame 2: Kecepatan render halaman publik di bawah 100 KB" loading="lazy" decoding="async">
        <img class="sm-frame" src="/assets/story3-f3.svg" alt="Frame 3: Brankas data JSON portabel dan privasi" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="sm-steps">
      <article class="sm-step on" style="--sc:#f59e0b" data-sm-step="0" role="button" tabindex="0" aria-pressed="true"><b>01 · Sumber penghasilan kreator</b><p>Arahkan fans ke tiket acara, tip/request via QRIS (Rencana), produk afiliasi bertanda jujur, dan Media Kit resmi untuk brand.</p></article>
      <article class="sm-step" style="--sc:#22d3ee" data-sm-step="1" role="button" tabindex="0" aria-pressed="false"><b>02 · Render SSR di bawah 100 KB gzip</b><p>Halaman publik dirender tanpa skrip pelacak iklan sehingga terbuka instan di browser bawaan Instagram, TikTok, dan jaringan 4G padat.</p></article>
      <article class="sm-step" style="--sc:#10b981" data-sm-step="2" role="button" tabindex="0" aria-pressed="false"><b>03 · Data 100% portabel milik kreator</b><p>Dokumen halaman memakai skema terstruktur. Ekspor konfigurasi mengikuti ketersediaan fitur.</p></article>
    </div>
  </div>
</section>

<section id="routing-domain" data-story-sec>
  <span class="eyebrow">${iconSvg("globe")} Routing Alamat &amp; Alternatif Domain Gratis</span>
  <h2>Punya alamat rapi dengan <span class="grad-text">setiap paket Swink</span>.</h2>
  <p class="sub">Tidak perlu membeli domain terpisah. Setiap halaman terbit mendapat dua jalur alamat bawaan. Domain pribadi sedang disiapkan.</p>
  <div class="bento-grid">
    <article class="bento-card span-6" style="--c1:#22d3ee;--c2:#10b981">
      <div class="bento-head"><span class="bento-tag">Alternatif Free Plan</span></div>
      <h3>Path utama + subdomain gratis</h3>
      <p>Pengguna Free, XRV, dan XLV memakai alamat kanonik berbasis path dan subdomain singkat yang langsung menampilkan halaman terbit. Alamat kanonik tetap swink.my.id/namamu.</p>
      <div class="route-url">swink.my.id/namamu<br>namamu.swink.my.id → halaman langsung</div>
    </article>
    <article class="bento-card span-6" style="--c1:#ff3e8a;--c2:#8b5cf6">
      <div class="bento-head"><span class="bento-tag">swink.xrv &amp; swink.xlv</span><span class="st">Rencana</span></div>
      <h3>Domain pribadi &amp; perubahan alamat</h3>
      <p>Domain pribadi yang tetap tampil di bilah alamat masih dalam persiapan untuk XRV/XLV. Jika kamu sudah mempunyai domain, kamu dapat mengaturnya sendiri sebagai pengalihan HTTPS 301 ke alamat Swink, tanpa biaya tambahan Swink. Alamat browser akan berubah ke Swink.</p>
      <div class="route-url">namamu.com → 301 → namamu.swink.my.id</div>
    </article>
  </div>
</section>

<section id="privasi-data" data-story-sec>
  <span class="eyebrow">${iconSvg("shield")} Privasi &amp; Kepemilikan Data</span>
  <h2>Data fans milikmu, bukan terkunci di platform.</h2>
  <p class="sub">Swink dibangun dengan prinsip privasi ketat sejak baris skema pertama.</p>
  <div class="plans-grid">
    <article class="bento-card" style="--c1:#10b981;--c2:#22d3ee">
      <div class="bento-head"><span class="bento-tag">Kontak Fans Privat</span><span class="st">Rencana ekspor</span></div>
      <h3>Tidak dijual, tidak masuk AI</h3>
      <p>Email dan WhatsApp fans tidak pernah ditampilkan publik, tidak dikirim ke model AI, tidak dicatat di log, dan dirancang bisa diekspor kreator.</p>
    </article>
    <article class="bento-card" style="--c1:#8b5cf6;--c2:#ff3e8a">
      <div class="bento-head"><span class="bento-tag">Statistik Ringan</span></div>
      <h3>Klik harian saja, tanpa angka pengikut</h3>
      <p>Kami hanya merekap jumlah klik harian per tautan tanpa skrip pelacakan lintas situs dan tanpa penghitung pengikut publik.</p>
    </article>
    <article class="bento-card" style="--c1:#f59e0b;--c2:#ec4899">
      <div class="bento-head"><span class="bento-tag">Kendali Indeks SEO</span></div>
      <h3>Muncul di Google hanya atas izinmu</h3>
      <p>Halaman kreator tidak langsung diindeks mesin pencari. Baru masuk sitemap setelah kreator sendiri mengaktifkan tombol izin indeks.</p>
    </article>
  </div>
</section>

<section id="panduan-lengkap" data-story-sec>
  <span class="eyebrow">${iconSvg("book")} Ringkasan Terperinci swink.my.id</span>
  <h2>Mengenal arsitektur, manfaat, dan status <span class="grad-text">Swink</span>.</h2>
  <article class="home-article glass">
    <div class="ha-grid">
      <div>
        <h3>1. Mengapa swink.my.id dibangun?</h3>
        <p>Kreator Indonesia dari lintas bidang—DJ, developer, YouTuber, kreator TikTok/IG, hingga streamer—sering terjebak di halaman link-in-bio yang seragam dan berat. <b>Swink</b> menyusun halaman dari 10 tipe blok terstruktur sehingga setiap panggung langsung mencerminkan karakter karyamu, bukan sekadar daftar tombol.</p>
        <h3>2. Fleksibel: Minimalis maupun Kaya Fitur</h3>
        <p>Kamu bebas memilih <b>Mode Ringkas (Tidak Full)</b> dengan pembungkus <b>Kosong</b> atau <b>Solid Matte</b> tanpa efek kaca untuk tampilan editorial super bersih, atau <b>Mode Layar Penuh (Scroll-Snap)</b> dengan kanvas atmosferik, vinyl berputar, dan tata letak Bento 6×3 untuk panggung yang maksimal.</p>
      </div>
      <div>
        <h3>3. Tiga Paket Jelas &amp; Jujur</h3>
        <p><b>swink.free</b> mendukung satu halaman publik dengan maksimal 3 layar dasar dan watermark Swink. <b>swink.xrv</b> membuka 6+1 layar, sampul modern, kanvas drag-and-drop 6×3, dan bebas watermark. <b>swink.xlv</b> membuka 9+1 layar flagship dengan kendali font, sudut kartu, dan pembungkus penuh.</p>
        <h3>4. Transparansi Prototipe &amp; Privasi</h3>
        <p>Pratinjau enam niche bisa dicoba tanpa akun. Login Google dan Studio untuk paket aktif tersedia. Cek <a href="/bayar">status QRIS langganan</a> sebelum membayar; paket aktif setelah transaksi terverifikasi manual. Domain sendiri dan tip QRIS kreator masih direncanakan. Kunjungan pertamamu menyimpan cookie sesi lokal ringan khusus untuk mematikan ulang animasi scrollytelling di kunjungan berikutnya—tanpa pelacak iklan.</p>
        <div class="actions" style="margin-top:12px">
          <a class="btn o" href="/artikel">Baca artikel &amp; tabel banding lengkap →</a>
          <a class="btn o" href="/fitur">Cek daftar status fitur</a>
        </div>
      </div>
    </div>
  </article>
</section>`
  };
}

function templateIndexPage(): PageMeta {
  const dj = NICHES[0]!;
  return {
    path: "/template",
    title: "Panggung Template per Niche",
    description: "Jelajahi 6 panggung template link-in-bio interaktif Swink untuk DJ, developer, YouTube, TikTok/Instagram, gaming, dan apartment.",
    activeNav: "/template",
    activeNicheSlug: dj.slug,
    body: `<section>
  <span class="eyebrow">${iconSvg("layers")} Galeri Panggung Interaktif</span>
  <h1>Satu mesin, <span class="grad-text">enam panggung khas</span>.</h1>
  <p class="sub">Pilih niche dan perangkat: monitor, tablet, atau iPhone. Geser demo desain multi-layar, atau buka preview hasil publish.</p>
  ${nicheTabs(dj.slug)}
  <div class="tpl classic-device-pair">
    ${renderDevicePreview(dj.key)}
    <div>
      <span class="st ok" style="margin:0 0 10px">${escapeHtml(dj.stageRole)}</span>
      <h2 style="font-size:30px">${escapeHtml(dj.name)}</h2>
      <p class="sub">${escapeHtml(dj.description)}</p>
      <p style="margin:0 0 16px">${escapeHtml(dj.contextNote)}</p>
      <ul>${dj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
      <div class="actions" style="margin-top:20px">
        <a class="btn" href="/studio?plan=xrv&niche=${dj.key}">${iconSvg("sliders")} Edit Preset di Studio (xrv+)</a>
        <a class="btn o" href="/preview/${dj.key}">Buka preview penuh</a>
        <a class="btn o" href="/daftar">Daftar akses awal</a>
      </div>
    </div>
  </div>
</section>`
  };
}

function nichePage(niche: NicheInfo): PageMeta {
  return {
    path: `/template/${niche.slug}`,
    title: `Panggung ${niche.name}`,
    description: niche.description,
    activeNav: "/template",
    activeNicheSlug: niche.slug,
    body: `<section>
  <span class="eyebrow">${iconSvg(({dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"} as const)[niche.key])} ${escapeHtml(niche.stageRole)}</span>
  <h1>Panggung <span class="grad-text">${escapeHtml(niche.name)}</span></h1>
  <p class="sub">${escapeHtml(niche.description)}</p>
  ${nicheTabs(niche.slug)}
  <div class="tpl classic-device-pair">
    ${renderDevicePreview(niche.key)}
    <div>
      <h2 style="font-size:28px">Konteks panggung ${escapeHtml(niche.name)}</h2>
      <p style="color:var(--ink);margin:0 0 16px">${escapeHtml(niche.contextNote)}</p>
      <ul>${niche.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
      <div class="actions" style="margin-top:20px">
        <a class="btn" href="/studio?plan=xrv&niche=${niche.key}">${iconSvg("sliders")} Edit Preset di Studio (xrv+)</a>
        <a class="btn o" href="/preview/${niche.key}">Buka preview penuh</a>
        <a class="btn o" href="/daftar">Daftar akses awal</a>
      </div>
    </div>
  </div>
</section>`
  };
}

function classicPreviewPage(niche: NicheInfo): PageMeta {
  return {path:`/preview/${niche.key}`,title:`Preview ${niche.name}`,description:`Contoh visual klasik ${niche.name}, hanya-baca.`,activeNav:"/template",activeNicheSlug:niche.slug,noindex:true,
    body:`<section id="classic-preview"><span class="eyebrow">${iconSvg("layers")} Pratinjau klasik · hanya-baca</span><h1>${escapeHtml(niche.name)} <span class="grad-text">Landing Page</span></h1><p class="sub">Desain demonstrasi, bukan profil pelanggan. Semua konten dan aksi hanyalah contoh.</p>${nicheTabs(niche.slug,false,true)}<div class="classic-full-preview">${renderStageCanvas(niche.key,"full")}</div><div class="actions"><a class="btn" href="/studio?plan=xrv&niche=${niche.key}">Coba di Studio</a><a class="btn o" href="/contoh/${niche.key}">Contoh output renderer publik</a></div></section>`};
}

function featuresPage(): PageMeta {
  return {
    path: "/fitur",
    title: "Fitur dan Status Pengembangan",
    description: "Daftar fitur Swink yang sudah ada di prototipe dan fitur yang masih direncanakan, disampaikan secara transparan.",
    activeNav: "/fitur",
    body: `<section>
  <span class="eyebrow">${iconSvg("bolt")} Transparan & Jujur</span>
  <h1>Dibangun untuk <span class="grad-text">fans</span>, bukan cuma klik.</h1>
  <p class="sub">Filter fitur di bawah untuk membedakan mana yang sudah bisa dicoba hari ini dan mana yang masih dalam rencana.</p>
  <div class="tabs" id="featFilter" role="tablist">
    <button type="button" class="on" style="--c1:#ff3e8a;--c2:#8b5cf6" data-feat="all">Semua (${FEATURES.length})</button>
    <button type="button" style="--c1:#10b981;--c2:#22d3ee" data-feat="proto">Ada di prototipe</button>
    <button type="button" style="--c1:#f59e0b;--c2:#ec4899" data-feat="plan">Rencana</button>
  </div>
  <div class="feat" id="featList">${FEATURES.map(
    (f) => `<div data-fk="${f.filterKey}"><b>${escapeHtml(f.title)}<span class="st${f.status === "Ada di prototipe" ? " ok" : ""}">${f.status}</span></b><span>${escapeHtml(f.desc)}</span></div>`
  ).join("")}</div>
</section>`
  };
}

function studioPage(): PageMeta {
  const options = NICHES.map((n) => `<option value="${n.key}">${escapeHtml(n.name)}</option>`).join("");
  return {
    path: "/studio",
    title: "Studio Editor Multi-Section",
    description: "Jelajahi demo 3, 7 atau 10 layar dari enam niche. Studio manual tersedia untuk akun dengan paket yang memenuhi syarat.",
    activeNav: "/studio",
    noindex: true,
    body: `<section id="studio">
  <span class="eyebrow">${iconSvg("sliders")} Studio Swink</span>
  <h1>Studio: <span class="grad-text">rakit panggungmu</span> sekarang.</h1>
  <p class="sub">Coba demo siap pakai dari enam niche. Pratinjau bebas dilihat tanpa akun; masuk untuk mengedit halaman. Paket Free menyediakan tiga layar dasar; unggah foto khusus XRV dan XLV aktif.</p>
  <div class="studio-auth-gate" aria-label="Batas pratinjau dan Studio kreator">
    <div><b>Studio kreator</b><p class="note">Masuk Google untuk verifikasi akun dan paket. Demo gratis tetap terbuka.</p></div>
  <div class="act-bar" id="studioEntry">
    <button class="btn" type="button" id="studioEnterBtn">${iconSvg("sliders")}<span>Masuk Studio</span></button>
    <a class="btn o" href="/harga">Lihat paket</a>
    <button class="btn o" type="button" id="studioDemoBtn" hidden>Lihat demo</button>
  </div>
  <p class="note" id="authStatus" role="status">Pilih demo atau masuk untuk mengedit panggung milikmu.</p></div>
  <div id="studioDemo">
    ${renderStudioClassicTemplates()}
    <div class="tabs" role="tablist" aria-label="Paket pratinjau">
      <button type="button" role="tab" aria-selected="false" data-demo-plan="free">Free · 3 layar</button>
      <button type="button" class="on" role="tab" aria-selected="true" style="--c1:#ff3e8a;--c2:#8b5cf6" data-demo-plan="xrv">XRV · 7 layar</button>
      <button type="button" role="tab" aria-selected="false" style="--c1:#f59e0b;--c2:#ec4899" data-demo-plan="xlv">XLV · 10 layar</button>
    </div>
    <div class="tpl">
      <div class="phone-wrap"><div class="phone"><div class="scr scr-snap gl-soft" id="demoScr" aria-label="Demo layar panggung"></div></div><div class="slide-nav-dots" id="demoDots"></div></div>
      <div class="form demo-information" style="max-width:none">
        <span class="st ok">Demo hanya-baca</span>
        <h2 id="demoTitle">Panggung XRV</h2>
        <label for="demoNiche">Pilih niche untuk pratinjau</label><select id="demoNiche">${options}</select>
        <div id="demoLayouts" class="ot-grid" aria-label="Pilihan template demo"></div>
        <p id="demoInfo">Lihat semua layar contoh dengan geser vertikal atau pilih nomor layar.</p>
        <a class="btn o" id="demoFullLink" href="/preview/dj">Lihat hasil landing page</a><div id="demoDjVariants" class="ot-grid" hidden role="group" aria-label="Pilih desain DJ di pratinjau"></div><p id="demoDjHelp" class="note" hidden>Pilih desain untuk melihatnya langsung di layar. Untuk audio asli, masuk Studio dan tempel tautan SoundCloud publik.</p>
        <p class="note">Tidak mengirim data, mengunggah file, mengekspor dokumen, atau menerbitkan website. Demo ini menggunakan contoh konten.</p>
        <a class="btn" href="/harga">${iconSvg("gem")} Pilih paket aktif</a>
      </div>
    </div>
  </div>
  <div class="tpl" id="studioEditor" hidden inert>
    <div class="phone-wrap">
      <div class="phone"><div class="scr scr-snap" id="stScr" style="--tb:#0a0614;--ti:#fff;--ta:#ff2fa3;--tai:#fff;--tr:999px">
        <div class="slide slide-1"><div class="av">${iconSvg("headphones")}</div><h3>Nama Kamu</h3><p class="s-sub">Tulis satu kalimat tentangmu</p></div>
      </div></div>
      <div class="slide-nav-dots" id="slideDots" aria-label="Lompat ke layar section"></div>
      <div class="note" id="planHint" style="text-align:center;margin-top:8px"></div>
    </div>

    <div class="form" style="max-width:none">
      <div class="st-head">
        <b>Identitas &amp; Panggung</b>
        <span class="st ok" id="planBadge">swink.free</span>
      </div>
      <div class="act-bar" role="toolbar" aria-label="Aksi cepat Studio">
        <button type="button" class="act-btn btn-back" data-web-back>${iconSvg("back")}<span>Kembali</span></button>
        <button type="button" class="act-btn btn-cancel" id="studioCancelBtn">${iconSvg("cancel")}<span>Batal</span></button>
        <button type="button" class="act-btn btn-del" id="clearMediaBtn">${iconSvg("trash")}<span>Hapus Media</span></button>
        <button type="button" class="act-btn btn-close" id="studioResetBtn">${iconSvg("close")}<span>Reset</span></button>
        <button type="button" class="btn" id="publishBtn" hidden style="padding:7px 14px;font-size:12.5px;margin-left:auto">${iconSvg("rocket")}<span>Terbitkan ke swink.my.id</span></button>
      </div>
      <section class="slot-card" id="draftPanel" hidden aria-label="Draf privat">
        <div class="slot-top"><b>Draf privat</b><span class="lock-tag open">Tidak terbit</span></div>
        <p class="note">Simpan draf, lalu buka preview renderer nyata untuk memeriksa ukuran Flip, Fold, ponsel, tablet, dan desktop. Tidak menerbitkan halaman.</p>
        <div class="act-bar">
          <button type="button" class="cp f" id="draftSaveBtn">Simpan draf</button>
          <button type="button" class="cp f" id="draftLoadBtn">Muat draf</button>
          <button type="button" class="cp f" id="draftDeleteBtn" disabled>Hapus draf</button>
          <button type="button" class="cp f" id="slugCheckBtn">Cek alamat</button>
          <a class="cp f" id="draftPreviewLink" hidden target="_blank" rel="noopener">Buka preview draf tersimpan ↗</a>
        </div>
        <p class="note" id="draftStatus" role="status" aria-live="polite">Isi alamat dan tautan valid terlebih dahulu.</p>
      </section>
      <nav class="studio-steps" id="studioSteps" aria-label="Langkah Studio">
        ${["Niche","Profil","Tautan","Konten","Preview","Terbitkan"].map((step,i)=>`<button type="button" data-wizard-step="${i}" aria-current="${i===0?"step":"false"}"><span>${i+1}</span>${step}</button>`).join("")}
      </nav>
      <p class="note" id="wizardHelp" role="status">Pilih niche panggung.</p>
      <div class="live-banner" id="liveShareBanner" hidden>
        <div>
          <b>${iconSvg("check")} Halamanmu sudah LIVE &amp; siap disebarkan!</b>
          <div class="addr" id="liveBannerUrl" style="margin:4px 0 0"></div>
        </div>
        <div class="act-bar" style="margin:0">
          <button type="button" class="cp f" id="liveCopyBtn">Salin Link</button>
          <a class="cp" id="liveOpenBtn" href="https://swink.my.id" target="_blank" rel="noopener" style="text-decoration:none">Buka Live ↗</a>
        </div>
      </div>

      <section class="wizard-panel" data-wizard-panel="0">
      <div class="row2">
        <div style="flex:1">
          <label for="sk">Niche panggung</label>
          <select id="sk">${options}</select>
        </div>
        <div style="flex:1">
          <label for="slayout">Mode layar panggung</label>
          <select id="slayout">
            <option value="full">Layar Penuh (Scroll-Snap)</option>
            <option value="flow">Ringkas / Tidak Full (Minimalis)</option>
          </select>
        </div>
      </div>

      <details class="slot-card onetap-card" id="oneTapStudio" open style="margin-bottom:12px">
        <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${iconSvg("bolt")} One-Tap Setup · Koleksi layout</b><span class="lock-tag open">cepat</span></summary>
        <p class="note" style="margin:4px 0 8px">Pilih layout awal sesuai niche. Isi profil dan konten pada langkah berikutnya; tinjau sebelum menerbitkan.</p>
        <div class="ot-grid" id="oneTapGrid" aria-label="Pilih template sesuai paket"></div>
      </details>
      </section>
      <section class="wizard-panel" data-wizard-panel="1" hidden>
      <div class="row2">
        <div style="flex:1">
          <label for="sn">Nama tampilan</label>
          <input id="sn" type="text" value="Nama Kamu" maxlength="40">
        </div>
        <div style="flex:1">
          <label for="su">Alamat halaman</label>
          <input id="su" type="text" value="namakamu" maxlength="24">
        </div>
      </div>
      <div class="addr" id="addr">swink.my.id/namakamu</div>
      <label for="sb">Bio singkat</label>
      <input id="sb" type="text" value="Tulis satu kalimat tentangmu" maxlength="90">

      <label>Warna aksen panggung</label>
      <div class="swatches" id="swatches">
        <button type="button" class="swatch on" style="--sw:#ff2fa3" data-accent="#ff2fa3" aria-label="Pink neon"></button>
        <button type="button" class="swatch" style="--sw:#3ddc97" data-accent="#3ddc97" aria-label="Hijau mint"></button>
        <button type="button" class="swatch" style="--sw:#22d3ee" data-accent="#22d3ee" aria-label="Biru cyan"></button>
        <button type="button" class="swatch" style="--sw:#ffd23f" data-accent="#ffd23f" aria-label="Kuning cerah"></button>
        <button type="button" class="swatch" style="--sw:#a855f7" data-accent="#a855f7" aria-label="Ungu elektrik"></button>
      </div>

      <label>3 lapisan profil · foto yang bisa diganti</label><p class="note">Avatar berada di depan sampul. Foto canvas berada di belakang seluruh halaman. Semua unggahan hanya XRV/XLV.</p>
      <div class="row2">
        <label class="up" id="faWrap" for="fa">${iconSvg("camera")} Foto profil<input id="fa" type="file" accept="image/*" hidden></label>
        <label class="up" id="fcWrap" for="fc">${iconSvg("layers")} Sampul atas <small class="lock-tag" id="lockCover">xrv+</small><input id="fc" type="file" accept="image/*" hidden></label>
        <label class="up" id="fbWrap" for="fb">${iconSvg("layers")} Foto canvas <small class="lock-tag" id="lockBg">xrv+</small><input id="fb" type="file" accept="image/*" hidden></label>
      </div>
      <div class="studio-photo-actions"><button type="button" class="cp" data-remove-photo="avatar">Hapus avatar</button><button type="button" class="cp" data-remove-photo="cover">Hapus sampul</button><button type="button" class="cp" data-remove-photo="background">Hapus canvas</button></div>
      <div class="row2" style="margin-top:8px">
        <div style="flex:1">
          <label for="sbg">Atau background kanvas kode <span class="lock-tag" id="lockCanvas">xrv+</span></label>
          <select id="sbg">
            <option value="none">Bawaan niche</option>
            <option value="aurora">Kanvas: Aurora Mesh</option>
            <option value="prism">Kanvas: Cyber Prism Horizon</option>
            <option value="borealis">Kanvas: Emerald Borealis Silk</option>
            <option value="sunset">Kanvas: Cinema Sunset</option>
            <option value="silk">Kanvas: Velvet Rose Silk</option>
          </select>
        </div>
      </div>
      <div class="note" id="upn">JPG, PNG, atau WebP. Diperkecil otomatis ke WebP; batas foto per halaman dan media per akun mengikuti paket.</div>
      <div class="crop-bar" id="cropBar" hidden>
        <span>${iconSvg("cursor")} Seret langsung foto di layar HP untuk geser posisi</span>
        <label style="margin:0;display:inline-flex;align-items:center;gap:5px">Zoom Profil <input id="azoom" type="range" min="1" max="2.4" step="0.05" value="1"></label>
        <label style="margin:0;display:inline-flex;align-items:center;gap:5px">Zoom Sampul <input id="czoom" type="range" min="1" max="2.4" step="0.05" value="1"></label>
        <button type="button" class="slot-jump" id="cropReset">Reset Posisi</button>
      </div>

      <div class="studio-appearance-grid">
        <label for="studioSurface">Tema permukaan<select id="studioSurface"><option value="">Bawaan template</option><option value="pastel">Pastel</option><option value="clay">Clay</option><option value="matte">Matte</option><option value="abstract">Abstract</option><option value="doodle">Doodle</option></select></label>
        <label for="buttonShape">Bentuk tombol<select id="buttonShape"><option value="">Bawaan template</option><option value="pill">Pill</option><option value="rounded">Rounded</option><option value="square">Kotak</option></select></label>
        <label for="sectionShape">Bentuk section<select id="sectionShape"><option value="">Bawaan template</option><option value="soft">Halus</option><option value="round">Bulat</option><option value="square">Kotak</option></select></label>
      </div>
      <div class="row2" style="margin-top:6px">
        <div style="flex:1">
          <label for="sfont">Font tipografi <span class="lock-tag" id="lockFont">xlv</span></label>
          <select id="sfont">
            <option value="system">Sistem (Sans)</option>
            <option value="mono">Monospace</option>
            <option value="serif">Editorial Serif</option>
            <option value="rounded">Bulat Modern</option>
          </select>
        </div>
        <div style="flex:1">
          <label for="sglass">Pembungkus section <span class="lock-tag" id="lockGlass">xlv</span></label>
          <select id="sglass">
            <option value="none">Kosong (Tanpa Kotak · Minimalis)</option>
            <option value="solid">Solid Matte (Tanpa Efek Glass)</option>
            <option value="soft" selected>Kaca Halus (Glass)</option>
            <option value="neon">Kaca Neon Glow</option>
            <option value="minimal">Garis Putus Minimal</option>
          </select>
        </div>
        <div style="flex:1">
          <label for="sradius">Sudut kartu <span class="lock-tag" id="lockRadius">xlv</span></label>
          <select id="sradius">
            <option value="13px">Halus (13px)</option>
            <option value="6px">Tajam (6px)</option>
            <option value="22px">Pil Modern (22px)</option>
          </select>
        </div>
      </div>

      </section>
      <section class="wizard-panel" data-wizard-panel="2" hidden>
        <label for="linkLayout">Susunan tombol tautan</label>
        <select id="linkLayout"><option value="list">Vertikal</option><option value="grid">Grid dua kolom</option></select>
        <div id="linksEditor"></div>
      </section>
      <section class="wizard-panel" data-wizard-panel="3" hidden>
      <div class="st-divider"></div>
      <div class="st-head">
        <b>Susunan Body Section (1 Layar Penuh / Scroll)</b>
        <span class="st ok" id="secCounter">Memuat paket</span>
      </div>
      <div class="suggest-bar" id="smartSuggest">
        <p id="suggestText">Saran layout otomatis sesuai niche &amp; paket aktif.</p>
        <button type="button" class="cp f" id="applySuggestBtn">Terapkan Saran Layout</button>
      </div>
      <div id="secList" class="sec-list"></div>
      <section id="nicheMediaPanel" class="slot-card" hidden>
        <h3 id="nicheMediaTitle">Konten niche</h3>
        <p class="note">Gunakan karya, foto, video dan dokumen milikmu atau yang berizin. Unggah hanya saat Terbitkan; file tetap privat sebelum terbit.</p>
        <div id="djControls" hidden><label><input id="djEnabled" type="checkbox" style="width:auto"> Tampilkan showcase DJ bergerak (Custom #1; hapus logo, audio atau media untuk menonaktifkan)</label><label for="djVariant">Desain showcase DJ</label><select id="djVariant"><option value="vinyl">Vinyl</option><option value="cassette">Cassette</option><option value="deck">Deck</option><option value="waveform">Waveform</option><option value="sleeve">Sleeve</option></select>
        <label for="djLogo">Logo PNG transparan (maks. 3 MB; diperkecil otomatis)</label><input id="djLogo" type="file" accept="image/png"><button id="djLogoRemove" class="cp" type="button">Hapus logo</button>
        <label for="djTitle">Judul showcase</label><input id="djTitle" maxlength="60" value="Showcase DJ">
        <section class="slot-card soundcloud-config">
          <h3>SoundCloud · Audio player</h3>
          <p class="note">Salin tautan lengkap track atau playlist publik milikmu dari SoundCloud. Tidak perlu unggah ulang audio dan tidak memakai kuota media Swink.</p>
          <label for="djSoundTitle">Judul mixtape</label><input id="djSoundTitle" type="text" maxlength="60" placeholder="Midnight Frequency">
          <label for="djSoundcloud">Tautan SoundCloud</label><input id="djSoundcloud" type="url" inputmode="url" maxlength="500" placeholder="https://soundcloud.com/nama/mixtape">
          <button type="button" class="cp f" id="djSoundTest">Coba audio player</button>
          <p id="djSoundStatus" class="note" role="status">Tempel tautan publik (bukan tautan pendek atau privat).</p>
          <div id="djSoundTestFrame" hidden></div>
        </section>
        <label for="gigTitle">Nama acara</label><input id="gigTitle" maxlength="60"><label for="gigDate">Waktu acara</label><input id="gigDate" type="datetime-local"><label for="gigVenue">Venue</label><input id="gigVenue" maxlength="60"><label for="gigCity">Kota</label><input id="gigCity" maxlength="60"><label for="gigLink">Tautan tiket (opsional)</label><input id="gigLink" type="url"><button id="gigSave" type="button" class="cp">Simpan agenda &amp; tambah berikutnya</button><div id="gigRows"></div></div>
        <div id="apartmentControls" hidden><label for="unitName">Nama unit</label><input id="unitName" maxlength="60"><label for="unitLocation">Lokasi</label><input id="unitLocation" maxlength="100"><label for="unitCapacity">Kapasitas (opsional)</label><input id="unitCapacity" maxlength="60" placeholder="2 tamu"><label for="unitAmenities">Fasilitas (pisahkan dengan koma)</label><input id="unitAmenities" maxlength="600" placeholder="Wi-Fi, smart lock, dapur"><label for="unitType">Jenis</label><select id="unitType"><option value="stay">Stay</option><option value="transit">Transit</option></select><label for="unitDuration">Durasi</label><select id="unitDuration">${["3 jam","6 jam","9 jam","12 jam","24 jam","harian"].map(d=>`<option>${d}</option>`).join("")}</select><label for="unitPrice">Harga (Rp)</label><input id="unitPrice" type="number" min="1" step="1"><label for="unitOriginalPrice">Harga awal (opsional)</label><input id="unitOriginalPrice" type="number" min="1" step="1"><label for="unitPromo">Label promo (opsional)</label><input id="unitPromo" maxlength="80" placeholder="Promo weekday"><button id="durationAdd" type="button" class="cp">Tambahkan harga durasi</button><div id="durationRows"></div><label for="unitBooking">URL pemesanan (opsional)</label><input id="unitBooking" type="url"><label for="unitPhotos">Foto unit (maks. 3 MB/foto)</label><input id="unitPhotos" type="file" multiple accept="image/jpeg,image/png,image/webp"><button id="unitSave" type="button" class="cp">Simpan unit &amp; tambah berikutnya</button><div id="unitRows"></div></div>
        <label for="nicheFiles">Tambahkan audio, video, PDF</label><input id="nicheFiles" type="file" multiple accept="audio/mpeg,audio/mp4,audio/ogg,video/mp4,video/webm,application/pdf"><p id="nicheMediaNote" class="note" role="status"></p><div id="nicheFileList"></div>
      </section>
      <div class="slot-card">
        <h3>Video eksternal</h3>
        <label for="studioVideo">Tautan video YouTube / TikTok</label>
        <input id="studioVideo" type="url" placeholder="https://www.youtube.com/watch?v=...">
        <label for="videoAspect">Bentuk frame video</label><select id="videoAspect"><option value="">Otomatis sesuai platform</option><option value="landscape">Landscape · 16:9</option><option value="portrait">Portrait · 9:16</option></select><label for="videoSlot">Layar video</label><select id="videoSlot"><option value="0">Custom #1</option><option value="1">Custom #2</option><option value="2">Custom #3</option></select>
        <label><input id="videoAutoplay" type="checkbox" checked style="width:auto"> Putar otomatis tanpa suara jika diizinkan browser</label>
        <label for="galleryInput">Galeri foto</label>
        <label for="photoSlot">Layar galeri</label><select id="photoSlot"><option value="0">Custom #1</option><option value="1" selected>Custom #2</option><option value="2">Custom #3</option></select>
        <input id="galleryInput" type="file" multiple accept="image/jpeg,image/png,image/webp">
        <p id="galleryNote" class="note" role="status">Foto diperkecil sebelum upload.</p><div id="galleryList" class="studio-gallery-list"></div>
        <label for="galleryUrl">Atau tautan gambar HTTPS</label><div class="row2"><input id="galleryUrl" type="url" placeholder="https://..."><button id="galleryUrlAdd" class="cp" type="button">Tambah</button></div>
      </div>
      </section>
      <section class="wizard-panel" data-wizard-panel="4" hidden>
        <h3>Tinjau tampilan</h3><p>Geser layar pratinjau di sebelah kiri sebelum lanjut. Pastikan tautan dan identitas benar.</p>

      <div class="st-divider"></div>
      <div class="sec-list">
        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${iconSvg("chevron")} SEO &amp; Pratinjau Share (OG Card)</b><span class="lock-tag open">aktif</span></summary>
          <div style="margin-top:8px;display:grid;gap:8px">
            <label style="display:flex;align-items:center;gap:8px;margin:0;cursor:pointer">
              <input id="seoIndex" type="checkbox" checked style="width:auto;margin:0">
              <span>Izinkan mesin pencari (Google) mengindeks halaman ini</span>
            </label>
            <label for="seoDesc" style="margin:0">Deskripsi singkat untuk Google &amp; WhatsApp (<span id="seoCount">0</span>/155)</label>
            <input id="seoDesc" type="text" maxlength="155" placeholder="Otomatis dari bio jika dikosongkan">
            <div class="og-card" id="ogCard">
              <div class="og-url" id="ogUrl">swink.my.id/namakamu</div>
              <b id="ogTitle">Nama Kamu | Swink</b>
              <p id="ogDesc">Tulis satu kalimat tentangmu</p>
            </div>
          </div>
        </details>

        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${iconSvg("chevron")} Impor dari Linktree</b><span class="lock-tag open">draft lokal</span></summary>
          <div style="margin-top:8px;display:grid;gap:8px">
            <label for="ltInput" style="margin:0">Tempel daftar tautan (satu per baris: <code>Judul | https://...</code> atau URL <code>linktr.ee/username</code>)</label>
            <textarea id="ltInput" rows="3" placeholder="Tiket Malam Ini | https://tiket.contoh.id&#10;Dengar Mixtape | https://soundcloud.com/contoh&#10;Booking EO | https://wa.me/628123456"></textarea>
            <div class="row2">
              <button type="button" class="cp f" id="ltImportBtn">Impor ke Layar 1</button>
            </div>
            <div class="note" id="ltNote" style="margin:0">Tempel teks langsung aktif di browser. Tarik otomatis langsung dari URL <code>linktr.ee</code> aktif saat server API terhubung (Rencana).</div>
          </div>
        </details>

        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${iconSvg("chevron")} Statistik Klik 7 Hari &amp; Upgrade Pro</b><span class="lock-tag open">analitik</span></summary>
          <div style="margin-top:8px;display:grid;gap:8px">
            <div class="metric-row"><b>Total klik 7 hari terakhir</b><span id="statsTotal">0 klik (belum terbit)</span></div>
            <div class="note" id="statsNote" style="margin:0">Statistik dihitung agregat harian tanpa menyimpan IP atau pelacak iklan. Rincian klik per tautan, hapus watermark, &amp; domain sendiri terbuka di <b>swink.xrv / swink.xlv</b>.</div>
            <div class="row2">
              <button type="button" class="cp" id="refreshStatsBtn">Muat Statistik Live</button>
              <a class="cp f" href="/harga" style="text-decoration:none;text-align:center">${iconSvg("rocket")} Upgrade swink.xrv / xlv</a>
            </div>
          </div>
        </details>

        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${iconSvg("chevron")} Ekspor / Impor JSON (page.schema.json v1)</b><span class="lock-tag open">portabel</span></summary>
          <div style="margin-top:8px;display:grid;gap:8px">
            <p class="note" style="margin:0">Data halamanmu milikmu sendiri. Unduh sebagai JSON standar v1 untuk backup, versi Git, atau muat ulang kapan saja.</p>
            <div class="row2">
              <button type="button" class="cp f" id="expJsonBtn">${iconSvg("book")} Unduh JSON</button>
              <label class="up" for="impJsonFile" style="margin:0;justify-content:center">${iconSvg("upload")} Muat JSON<input id="impJsonFile" type="file" accept="application/json,.json" hidden></label>
            </div>
            <div class="note" id="jsonNote" style="margin:0"></div>
          </div>
        </details>
      </div>

      <div class="st-divider"></div>
      <div class="ai-box" id="aiGuide">
        <div class="st-head">
          <b>${iconSvg("bolt")} Pemandu AI Swink</b>
          <span class="st">Asisten · saran opsional</span>
        </div>
        <p class="note" style="margin:0 0 10px">Pemandu hanya tanya jawab dan memberi saran struktur—tidak mengubah halamanmu tanpa kamu klik terapkan.</p>
        <div class="blk-pills" id="aiGoals">
          <button type="button" class="blk-pill on" data-goal="dj">${iconSvg("headphones")} Jual tiket &amp; gig</button>
          <button type="button" class="blk-pill" data-goal="dev">${iconSvg("code")} Portofolio &amp; repo</button>
          <button type="button" class="blk-pill" data-goal="yt">${iconSvg("video")} Video &amp; sponsor</button>
          <button type="button" class="blk-pill" data-goal="sm">${iconSvg("gem")} Afiliasi &amp; brand</button>
          <button type="button" class="blk-pill" data-goal="gm">${iconSvg("gem")} Live &amp; donasi</button>
          <button type="button" class="blk-pill" data-goal="apartment">${iconSvg("home")} Properti &amp; booking</button>
        </div>
        <div class="blk-inspector" id="aiReply" style="margin-top:10px">
          <div style="font-size:13px"><b id="aiTitle">Panduan Panggung DJ / Nightlife</b></div>
          <ol id="aiSteps" class="ai-steps"></ol>
          <label for="aiPurpose">Apa yang ingin dibantu?</label>
          <select id="aiPurpose"><option value="layout">Susunan section</option><option value="profil">Profil &amp; bio</option><option value="tautan">Urutan tautan</option><option value="seo">Judul &amp; metadata</option></select>
          <button type="button" class="cp f" id="aiAskBtn">Minta saran AI</button>
          <p class="note" id="aiSource" role="status">Panduan lokal. Saran model hanya jika layanan tersedia.</p>
          <label for="aiKeywords">Kata kunci bio (tetap di perangkat)</label>
          <input id="aiKeywords" maxlength="90" placeholder="House, Jakarta, booking acara">
          <button class="cp f" id="aiBioBtn" type="button">Buat 3 opsi bio</button>
          <div id="aiBioOptions" class="ai-bio-options"></div>
          <button type="button" class="cp f" id="aiApplyBtn">Terapkan saran struktur ke Studio</button>
        </div>
      </div>
      </section>
      <section class="wizard-panel" data-wizard-panel="5" hidden>
        <h3>Terbitkan panggung</h3>
        <p>Periksa kembali alamat dan paket akun. Studio akan meminta verifikasi server sebelum menyimpan.</p>
      </section>
      <div class="studio-step-actions"><button type="button" class="btn o" id="wizardBack">${iconSvg("back")} Sebelumnya</button><button type="button" class="btn" id="wizardNext">Lanjut</button></div>
      <p class="note" id="secMsg" role="status"></p>
    </div>
  </div>
</section>`
  };
}

function articlePage(): PageMeta {
  return {
    path: "/artikel",
    title: "Cerita Swink dan Perbandingan Layanan",
    description: "Penjelasan jujur tentang apa itu Swink, masalah link-in-bio seragam, manfaat untuk kreator, dan perbandingan dengan Linktree, Beacons, dan Lynk.id.",
    activeNav: "/artikel",
    body: `<section id="artikel"><div class="art">
  <div class="toc" role="navigation" aria-label="Daftar isi">
    <a href="#k-apa" class="on">Apa itu Swink</a>
    <a href="#k-masalah">Masalahnya</a>
    <a href="#k-manfaat">Manfaat</a>
    <a href="#k-niche">Per niche</a>
    <a href="#k-banding">Perbandingan</a>
    <a href="#k-jujur">Catatan jujur</a>
    <a href="#k-faq">Tanya jawab</a>
  </div>
  <article class="prose">
    <p class="meta">Bacaan sekitar 6 menit · Diperbarui Desember 2026.</p>
    <h1>Swink: halaman bio yang dibuat untuk <span class="grad-text">niche-mu</span>.</h1>
    <div class="tldr"><b>Intinya</b>Swink adalah pembuat halaman link-in-bio yang disusun dari blok dan template khusus niche: DJ, developer, kreator video, dan gamer. Saat ini tersedia sebagai beta. Login Google, demo, serta Studio untuk paket aktif tersedia. Cek <a href="/bayar">status pembayaran QRIS langganan</a>; konfirmasi transaksi manual dibutuhkan. Domain pribadi langsung masih dalam persiapan.</div>
    <h3 id="k-apa">Apa itu Swink?</h3>
    <p>Instagram dan TikTok hanya memberi satu tempat untuk tautan: bio. Layanan link-in-bio mengisi tempat itu dengan satu alamat yang membuka halaman berisi semua tautanmu. Swink melakukan hal yang sama, tetapi halamannya disusun dari blok seperti jadwal gig, repo kode, video terbaru, atau jadwal live, dan setiap niche punya panggung sendiri.</p>
    <h3 id="k-masalah">Masalah yang ingin diselesaikan</h3>
    <p>Halaman bio umum itu rapi, tapi terasa seragam. Seorang DJ butuh jadwal manggung dan tombol tiket. Developer butuh repo dan potongan kode. Gamer butuh jadwal live dan tautan donasi. Ketika semuanya dipaksa masuk ke deretan tombol yang sama, fans datang, mengeklik satu tautan, lalu pergi tanpa merasa mengenal kreatornya lebih dekat.</p>
    <div class="pull">Halaman bio seharusnya terasa seperti panggung kreatornya, bukan daftar tombol.</div>
    <h3 id="k-manfaat">Apa untungnya buat kreator?</h3>
    <ul class="bn">
      <li><b>Tampilan yang khas niche.</b> Template dan efek kaca yang tidak seragam.<span class="st ok">Ada di prototipe</span></li>
      <li><b>Ringan di HP lemah.</b> Render ditunda sampai bagian terlihat dan ada mode hemat otomatis.<span class="st ok">Ada di prototipe</span></li>
      <li><b>Mudah ditemukan.</b> Halaman publik yang ramah mesin pencari, hanya jika kreator mengizinkan.<span class="st">Rencana</span></li>
      <li><b>Daftar fans milik kreator.</b> Email atau WhatsApp yang bisa diekspor, bukan terkunci di platform.<span class="st">Rencana</span></li>
      <li><b>Pemasukan lokal.</b> Tip dan request lagu lewat QRIS.<span class="st">Rencana</span></li>
      <li><b>Pindah dengan mudah.</b> Impor tautan dari layanan lama.<span class="st">Rencana</span></li>
    </ul>
    <h3 id="k-niche">Template untuk tiap niche</h3>
    <p><b>DJ dan nightlife:</b> panggung scrollytelling dengan sorot lampu, jadwal gig, mixtape, dan guest list. <b>Developer:</b> gaya terminal dengan repo, snippet kode, dan sponsor. <b>YouTube:</b> video terbaru, subscribe, dan membership. <b>TikTok dan Instagram:</b> media kit, kolaborasi, dan tautan afiliasi. <b>Gaming:</b> penanda live, jadwal stream, donasi, dan Discord. Semuanya bisa dicoba di halaman <a href="/template">Panggung Template</a>.</p>
    <h3 id="k-banding">Dibandingkan dengan yang lain</h3>
    <p>Berikut perbandingan dengan tiga layanan yang sudah berjalan. Data diambil dari halaman dan ulasan pihak ketiga per akhir 2026, jadi cek situs resminya sebelum memutuskan karena harga bisa berubah.</p>
    <div class="tw" role="region" aria-label="Tabel perbandingan" tabindex="0"><table>
      <thead><tr><th>Aspek</th><th class="t">Swink (beta)</th><th>Linktree</th><th>Beacons</th><th>Lynk.id</th></tr></thead>
      <tbody>
        <tr><td>Fokus</td><td class="t">Panggung dan blok khusus niche</td><td>Link-in-bio serba guna, sangat populer</td><td>Serba ada: toko, email, media kit</td><td>Link-in-bio plus toko produk digital untuk Indonesia</td></tr>
        <tr><td>Paket gratis</td><td class="t">1 halaman · 3 layar · watermark (saat Free aktif)</td><td>Ada, analitik 28 hari, logo Linktree tampil</td><td>Ada</td><td>Ada (Basic, tanpa langganan)</td></tr>
        <tr><td>Berbayar</td><td class="t">${PLANS.filter(p=>p.price>0).map(p=>`${escapeHtml(p.name)} ${formatIdr(effectivePrice(p))}/bulan`).join("; ")}</td><td>Mulai sekitar $8/bulan ($6 tahunan)</td><td>Creator sekitar $10/bulan</td><td>Pro Rp99.000/bulan</td></tr>
        <tr><td>Pembayaran lokal</td><td class="t">QRIS langganan · verifikasi manual (<a href="/bayar">cek status</a>)</td><td>Lewat Stripe</td><td>Lewat Stripe</td><td>E-wallet, virtual account, kartu</td></tr>
        <tr><td>Siap dipakai</td><td class="t">Beta · akun Google dan penerbitan halaman</td><td>Ya</td><td>Ya</td><td>Ya</td></tr>
      </tbody>
    </table></div>
    <p>Artinya: kalau kamu perlu jualan produk digital hari ini di Indonesia, Lynk.id sudah siap. Kalau butuh ekosistem yang matang dan luas, Linktree atau Beacons lebih aman. Swink menargetkan kreator yang mementingkan tampilan khas niche dan kepemilikan data fans.</p>
    <p class="src">Sumber: halaman perbandingan <a href="https://beacons.ai/i/compare/beacons-vs-linktree" target="_blank" rel="noopener">Beacons</a>, ulasan harga <a href="https://replug.io/blog/linktree-pricing" target="_blank" rel="noopener">Linktree</a>, dan ulasan <a href="https://quasa.io/id/media/lynkid-atau-linktree-untuk-jual-produk-digital-di-indonesia" target="_blank" rel="noopener">Lynk.id</a>. Dicek Desember 2026.</p>
    <h3 id="k-jujur">Catatan jujur: yang belum ada</h3>
    <p>Swink menyediakan akun Google terverifikasi, editor, draf privat, dan halaman publik. Pembayaran QRIS untuk langganan mengikuti status kanal resmi di <a href="/bayar">halaman bayar</a> dan memerlukan verifikasi manual. Tip QRIS kreator serta pemetaan domain pribadi langsung masih direncanakan; alamat bawaan Swink sudah tersedia.</p>
    <h3 id="k-faq">Pertanyaan umum</h3>
    <details><summary>Apakah Swink gratis?</summary><p>Demo gratis tersedia tanpa akun. Saat Free aktif, akun Google terverifikasi dapat menerbitkan satu halaman dasar dengan maksimal tiga layar dan watermark. Domain sendiri direncanakan untuk XRV atau XLV.</p></details>
    <details><summary>Data fans milik siapa?</summary><p>Rencananya milik kreator dan bisa diekspor kapan saja.</p></details>
    <details><summary>Apakah halamanku muncul di Google?</summary><p>Hanya jika kamu mengizinkannya lewat pengaturan. Tanpa izin, halamanmu tidak dimasukkan ke sitemap.</p></details>
    <details><summary>Bisa memakai domain sendiri?</summary><p>Pemetaan domain pribadi langsung belum tersedia. Alamat bawaan berbentuk swink.my.id/namamu serta namamu.swink.my.id. Jika sudah punya domain sendiri, gunakan pengalihan HTTPS dari penyedia domainmu; alamat browser akan berpindah ke Swink.</p></details>
    <details><summary>Apakah cepat di HP yang lemah?</summary><p>Itu salah satu target utama. Halaman memakai render bertahap dan mode hemat yang aktif otomatis di perangkat kecil.</p></details>
    <div class="cta"><b>Coba dulu, gratis.</b><p>Jelajahi demo 7 atau 10 layar. Pilih paket aktif untuk merakit dan menerbitkan halamanmu.</p><div class="actions"><a class="btn" href="/studio">${iconSvg("sliders")} Buka Studio</a><a class="btn o" href="/daftar">${iconSvg("rocket")} Daftar akses awal</a></div></div>
  </article>
</div></section>`
  };
}

function priceBlock(p: PlanInfo, now: Date): string {
  const promo = promoActive(p, now);
  const now_ = formatIdr(effectivePrice(p, now));
  const cut = promo && p.originalPrice !== undefined ? `<s class="price-cut">${formatIdr(p.originalPrice)}</s>` : "";
  const promoTag = promo ? `<span class="price-promo">${escapeHtml(p.promoLabel ?? "")}</span>` : "";
  return `<div class="price-row">
        <span class="price-now">${now_}</span>
        <span class="price-per">/bulan</span>
        ${cut}${promoTag}
      </div>`;
}

/** Kalimat subjudul /harga; hanya pakai paket berbayar yang benar-benar ada. */
function subPriceSentence(now: Date): string {
  const paid = PLANS.filter((p) => p.price > 0);
  if (!paid.length) return "Daftar paket Swink.";
  const names = paid.map((p) => escapeHtml(p.name)).join(" dan ");
  const promos = paid.filter((p) => promoActive(p, now));
  const prices = paid.map((p) => formatIdr(effectivePrice(p, now))).join(" dan ");
  const cut = promos.length
    ? `, turun dari harga normal ${promos.map((p) => formatIdr(p.originalPrice ?? p.price)).join(" dan ")}`
    : "";
  return `Harga perkenalan grand opening: ${names} ${prices} per bulan${cut}. Pembayaran QRIS mengikuti status kesiapan kanal resmi.`;
}

function qrisVisual(): string {
  return `<div class="qris-ph" data-qris-placeholder role="img" aria-label="Pembayaran belum tersedia"><b>QR</b><small>Pembayaran belum tersedia</small></div>
    <img class="qris-img" data-qris-image alt="QRIS merchant resmi" hidden decoding="async">
    <p class="meta" data-qris-merchant hidden></p>`;
}

function qrisBlock(now: Date): string {
  const paid = PLANS.filter((p) => p.price > 0);
  const priceList = paid
    .map((p) => `<li>${escapeHtml(p.name)} — <b data-qris-amount="${p.id}">${formatIdr(effectivePrice(p, now))}</b>/bulan</li>`)
    .join("");
  const body = qrisVisual();

  return `<section id="bayar-qris" class="bento-card qris-card">
  <div class="bento-head">
    <span class="bento-tag">${iconSvg("phone")} Pembayaran QRIS</span>
    <span class="st" data-qris-state>Belum tersedia</span>
  </div>
  <h2 style="font-size:24px;margin:4px 0 6px">Bayar langganan lewat <span class="grad-text">QRIS</span>.</h2>
  <p>Jika status kanal resmi Aktif, masuk dengan Google, pilih paket, lalu unggah bukti pembayaran melalui akun yang sama.</p>
  <div class="qris-grid">
    <div class="qris-visual">${body}</div>
    <div class="qris-info">
      <ul class="plan-list">${priceList}</ul>
      <p class="note" data-qris-inactive>Pembayaran belum tersedia. Jangan transfer.</p><p class="note" data-qris-active hidden>Pembayaran perlu konfirmasi transaksi asli secara manual.</p>
      <a class="btn o" href="/bayar" style="width:100%;justify-content:center">${iconSvg("payment")} Lihat status QRIS</a>
    </div>
  </div>
</section>`;
}

function payModal(now: Date): string {
  const terms = PLANS.filter((p) => p.price > 0)
    .map(
      (p) => `<button class="pm-term" type="button" data-pay-goto="${p.id}">
      <span><span class="pt-l">${escapeHtml(p.name)}</span><span class="pt-s">${escapeHtml(p.screenLabel)} · maks ${p.maxSections} section</span></span>
      <span class="pt-r"><b>${formatIdr(effectivePrice(p, now))}</b><small>/bulan</small></span>
    </button>`
    )
    .join("");
  return `<div class="pay-modal" id="payModal" hidden>
  <div class="pay-modal-box" role="dialog" aria-modal="true" aria-labelledby="payModalTitle">
    <button class="pm-close" type="button" data-pay-close aria-label="Tutup">${iconSvg("close")}</button>
    <span class="bento-tag">${iconSvg("phone")} QRIS</span>
    <h2 id="payModalTitle">Pilih paket</h2>
    <p class="pm-sub">Harga perkenalan grand opening. Setelah paket dipilih, nominal QRIS tampil di halaman bayar.</p>
    ${terms}
    <p class="pm-foot">Belum punya akun? <a href="/daftar">Daftar akses awal</a> dulu.</p>
  </div>
</div>`;
}

function payPage(): PageMeta {
  const now = new Date();
  const paid = PLANS.filter((p) => p.price > 0);
  const opts = paid
    .map(
      (p) => `<button class="pay-opt" type="button" data-pay-plan="${p.id}" aria-pressed="${p.id === (paid[0]?.id ?? "")}">
      <span><span class="po-name">${escapeHtml(p.name)}</span><span class="po-meta">${escapeHtml(p.screenLabel)} · maks ${p.maxSections} section</span></span>
      <span class="po-price" data-qris-amount="${p.id}">${formatIdr(effectivePrice(p, now))}</span>
    </button>`
    )
    .join("");
  const visual = qrisVisual();
  const details = paid
    .map((p) => {
      const amount = effectivePrice(p, now);
      return `<div class="pay-detail" data-pay-detail="${p.id}"${p.id === (paid[0]?.id ?? "") ? "" : " hidden"}>
    <div class="bento-card qris-card">
      <div class="bento-head"><span class="bento-tag">${escapeHtml(p.name)}</span><span class="st" data-qris-state>Belum tersedia</span></div>
      <h2 style="font-size:26px;margin:4px 0 6px"><span data-qris-amount="${p.id}">${formatIdr(amount)}</span><span style="font-size:14px;color:var(--mut);font-weight:500"> /bulan</span></h2>
      <div class="qris-grid">
        <div class="qris-visual">${visual}</div>
        <div class="qris-info">
          <div data-qris-active hidden><ol class="plan-list">
            <li>Masuk dengan <a href="/auth/google">akun Google</a> terlebih dahulu. Setelah masuk, kembali ke halaman Bayar. Buka m-banking atau e-wallet, pilih menu <b>QRIS</b>.</li>
            <li>Scan kode QRIS, cocokkan nama merchant di aplikasi pembayaran dengan nama di atas, lalu pastikan nominal <b data-qris-amount="${p.id}">${formatIdr(amount)}</b>.</li>
            <li>Simpan bukti bayar, login Google, lalu unggah bukti dengan email akun yang sama.</li>
          </ol>
          <p class="note">Paket aktif setelah transaksi asli ditemukan pada ledger merchant, bukan dari screenshot saja.</p>
          <p class="note"><a href="/auth/google">Login dengan Google</a> sebelum mengirim bukti. Paket aktif hanya setelah konfirmasi manual.</p><form class="payment-form" data-payment-form>
            <input name="customer_name" required maxlength="100" placeholder="Nama lengkap" aria-label="Nama lengkap">
            <input name="email" type="email" required maxlength="160" placeholder="Email akun Google" aria-label="Email">
            <input type="hidden" name="plan" value="${p.id}"><input type="hidden" name="amount" value="${amount}">
            <label>Bukti pembayaran (JPG, PNG, WEBP, PDF; maksimal 5 MB)<input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required></label>
            <button class="btn" type="submit" style="width:100%;justify-content:center">${iconSvg("upload")} Kirim bukti pembayaran</button><div class="note" data-payment-result role="status"></div>
          </form></div><p class="note" data-qris-inactive>Pembayaran belum tersedia. Jangan transfer.</p>
        </div>
      </div>
    </div>
  </div>`;
    })
    .join("");
  return {
    path: "/bayar",
    title: "Bayar Langganan via QRIS",
    description: "Halaman pembayaran Swink: pilih paket xrv atau xlv, bayar bulanan lewat QRIS, lalu kirim bukti transfer.",
    activeNav: "/harga",
    noindex: true,
    body: `<section id="bayar">
  <span class="eyebrow">${iconSvg("phone")} Pembayaran QRIS</span>
  <h1>Pilih paket, bayar sekali <span class="grad-text">lewat QRIS</span>.</h1>
  <p class="sub">Harga perkenalan grand opening. Pilih paket di bawah untuk melihat nominal dan langkah pembayarannya.</p>
  <div class="pay-choose">${opts}</div>
  ${details}
  <div class="actions" style="margin-top:26px">
    <a class="btn o" href="/harga">${iconSvg("gem")} Lihat semua paket</a>
    <a class="btn o" href="/daftar">${iconSvg("rocket")} Daftar akses awal</a>
  </div>
</section>
${payModal(now)}`
  };
}

function pricingPage(): PageMeta {
  const now = new Date();
  const planCards = PLANS.map(
    (p) => `<article class="bento-card plan-card${p.featured ? " featured" : ""}" style="--c1:${p.c1};--c2:${p.c2}">
      <div class="bento-head">
        <span class="bento-tag">${escapeHtml(p.badge)}</span>
        <span class="st ok">${escapeHtml(p.screenLabel)}</span>
      </div>
      <h2 style="font-size:28px;margin:4px 0 0">${escapeHtml(p.name)}</h2>
      ${priceBlock(p, now)}
      <p>${escapeHtml(p.tagline)}</p>
      <ul class="plan-list">${p.benefits.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
      <div class="actions" style="margin-top:auto;padding-top:12px">
        <a class="btn${p.featured ? "" : " o"}" href="/studio?plan=${p.id}" style="width:100%;justify-content:center">${iconSvg("sliders")} Coba demo ${escapeHtml(p.name)}</a>
        ${p.price > 0 ? `<button class="btn o" type="button" data-pay-open style="width:100%;justify-content:center">${iconSvg("payment")} Pilih paket</button>` : ""}
      </div>
    </article>`
  ).join("");

  return {
    path: "/harga",
    title: "Paket Swink (free, xrv, xlv)",
    description: "Daftar paket Swink: Free 3 layar, XRV 7 layar dan XLV 10 layar.",
    activeNav: "/harga",
    body: `<section>
  <span class="eyebrow">${iconSvg("gem")} Daftar Paket Swink</span>
  <h1>Pilih panggung: <span class="grad-text">free, xrv, atau xlv</span>.</h1>
  <p class="sub">${subPriceSentence(now)}</p>
  <div class="plans-grid">${planCards}</div>
  ${qrisBlock(now)}
  <div class="actions" style="margin-top:26px">
    <a class="btn" href="/daftar">${iconSvg("rocket")} Daftar akses awal</a>
    <a class="btn o" href="/fitur">${iconSvg("bolt")} Cek status fitur</a>
  </div>
</section>`
  };
}

function signupPage(): PageMeta {
  const options = NICHES.map((n) => `<option value="${n.key}">${iconSvg(({dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"} as const)[n.key])} ${escapeHtml(n.name)}</option>`).join("");
  return {
    path: "/daftar",
    title: "Daftar Akses Awal",
    description: "Formulir pratinjau pendaftaran akses awal Swink untuk kreator Indonesia.",
    activeNav: "/daftar",
    noindex: true,
    body: `<section id="mulai" class="center-sec">
  <span class="eyebrow">${iconSvg("rocket")} Akses Awal Kreator</span>
  <h1>Jadi yang pertama <span class="grad-text">naik panggung</span>.</h1>
  <p class="sub">Masuk atau buat akun dengan Google. Pratinjau tidak membutuhkan akun; akun Free dapat membuat satu panggung dengan tiga layar saat fitur Free tersedia.</p>
  <div class="form" id="frm">
    <button class="btn o" id="googleBtn" type="button" style="width:100%;justify-content:center;margin-bottom:14px">${iconSvg("rocket")} Lanjutkan dengan Google</button>
    <div class="note" id="googleNote" role="status" style="margin:0 0 12px;text-align:center">Sesi akun aman. Google hanya meminta izin profil dasar.</div>
    <div class="st-divider"></div>
    <p class="note">Belum siap mendaftar? Coba template semua niche tanpa login.</p>
    <label for="ni">Pilih niche panggung</label>
    <select id="ni">${options}</select>
    <a class="btn o" href="/studio" style="width:100%;justify-content:center;margin-top:12px">Coba demo gratis</a>
    <div class="act-bar" style="margin-top:10px;justify-content:center">
      <button type="button" class="act-btn btn-back" data-web-back>${iconSvg("back")}<span>Kembali</span></button>
      <a href="/privasi" class="act-btn">Privasi</a>
    </div>
  </div>
</section>`
  };
}

function privacyPage(): PageMeta {
  return {
    path: "/privasi",
    title: "Kebijakan Privasi (Privacy Policy)",
    description: "Kebijakan Privasi resmi Swink (swink.my.id): penggunaan data Google OAuth, cookie fungsional, kepatuhan UU PDP No. 27/2022, dan hak ekspor/hapus data.",
    activeNav: "/privasi",
    body: `<section class="prose" style="max-width:780px">
  <span class="eyebrow">${iconSvg("lock")} Privasi &amp; Data · Privacy Policy</span>
  <h1>Kebijakan Privasi <span class="grad-text">Swink</span>.</h1>
  <p class="meta">Berlaku untuk seluruh layanan swink.my.id, swink-ai.my.id, dan swink-xrvlv.my.id · Efektif Desember 2026.</p>

  <h3>1. Data yang Kami Kumpulkan</h3>
  <p>Swink hanya mengumpulkan data minimum yang diperlukan untuk mengoperasikan akun dan halaman panggungmu:</p>
  <ul>
    <li><b>Data Login Google (OAuth 2.0):</b> saat kamu masuk dengan Google, kami hanya meminta ruang lingkup dasar <code>openid</code>, <code>email</code>, dan <code>profile</code> (ID akun Google, alamat email, dan nama tampilan). Kami <b>tidak</b> mengakses Gmail, Google Drive, kontak, atau data sensitif lainnya.</li>
    <li><b>Data Panggung Kreator:</b> nama panggung (slug), isi blok halaman (<code>page.schema.json</code> v1), gambar profil/sampul yang kamu unggah, dan status paket (<code>swink.free</code>, <code>swink.xrv</code>, <code>swink.xlv</code>).</li>
    <li><b>Data Langganan:</b> untuk pembayaran QRIS, kami menyimpan nama, email akun, paket, nominal, bukti pembayaran, referensi transaksi, status review, dan nomor struk untuk mencocokkan transaksi serta mengaktifkan paket. Bukti dapat memuat data finansial; unggah hanya bukti transaksi yang diperlukan, jangan sertakan PIN, kata sandi, atau OTP. Bukti tidak ditampilkan kepada pengunjung publik.</li>
    <li><b>Statistik Agregat:</b> jumlah klik harian per tautan secara agregat tanpa menyimpan alamat IP mentah atau sidik jari perangkat pengunjung.</li>
  </ul>

  <h3>2. Penggunaan Data &amp; Kepatuhan Google API Services</h3>
  <p>Penggunaan informasi yang diterima Swink dari Google API mematuhi <b>Google API Services User Data Policy</b>, termasuk persyaratan <i>Limited Use</i>. Data akun hanya dipakai untuk autentikasi sesi, menerbitkan halaman ke <code>swink.my.id/{slug}</code>, dan menegakkan batas paket. Kami tidak pernah menjual data pengguna ke pihak ketiga, tidak memasang piksel iklan lintas situs, dan tidak mengirim email/kontak fans ke model AI.</p>

  <h3>3. Cookie yang Digunakan</h3>
  <ul>
    <li><code>swink_session</code> (HttpOnly, Secure, SameSite=Lax): menjaga sesi login akun secara aman selama maks 14 hari.</li>
    <li><code>swink_seen_story</code>: cookie lokal ringan untuk mematikan ulang animasi scrollytelling setelah kunjungan pertama.</li>
  </ul>

  <h3>4. Hak Ekspor, Koreksi &amp; Penghapusan Data (UU PDP No. 27/2022)</h3>
  <p>Kamu berhak mengekspor seluruh isi halaman kapan saja dalam format JSON standar (<code>page.schema.json</code> v1) langsung dari Studio, mencabut akses Google OAuth melalui pengaturan Akun Google, atau meminta penghapusan permanen akun dan media melalui email <a href="mailto:clubsnight.id@gmail.com">clubsnight.id@gmail.com</a>.</p>

  <h3>5. Kontak Pengendali Data</h3>
  <p>Pertanyaan privasi atau permintaan penghapusan data dapat dikirim ke <a href="mailto:clubsnight.id@gmail.com">clubsnight.id@gmail.com</a> dengan subjek <code>[Privasi Swink]</code>.</p>
</section>`
  };
}

function termsPage(): PageMeta {
  return {
    path: "/ketentuan",
    title: "Ketentuan Layanan (Terms of Service)",
    description: "Ketentuan Layanan resmi Swink (swink.my.id): kepemilikan konten, aturan slug & domain, konten yang dilarang, dan moderasi layanan.",
    activeNav: "/ketentuan",
    body: `<section class="prose" style="max-width:780px">
  <span class="eyebrow">${iconSvg("book")} Ketentuan Layanan · Terms of Service</span>
  <h1>Aturan main di <span class="grad-text">Swink</span>.</h1>
  <p class="meta">Berlaku untuk seluruh pengguna swink.my.id, swink-ai.my.id, dan swink-xrvlv.my.id · Efektif Desember 2026.</p>

  <h3>1. Penerimaan Ketentuan</h3>
  <p>Dengan membuat akun, mengakses Studio, atau menerbitkan halaman di <code>swink.my.id</code>, kamu menyetujui Ketentuan Layanan ini serta <a href="/privasi">Kebijakan Privasi Swink</a>.</p>

  <h3>2. Kepemilikan &amp; Tanggung Jawab Konten</h3>
  <p>Seluruh teks, tautan, gambar, dan data JSON yang kamu buat tetap menjadi milikmu. Kamu memberi Swink izin non-eksklusif sebatas untuk menyimpan, merender, dan menayangkan halaman panggungmu ke publik. Kamu bertanggung jawab penuh atas legalitas tautan tujuan dan hak cipta aset yang diunggah.</p>

  <h3>3. Konten yang Dilarang (UU ITE &amp; Keamanan Publik)</h3>
  <p>Pengguna dilarang menerbitkan halaman yang berisi atau mengarah ke phishing, penipuan keuangan, malware, perjudian ilegal, pornografi ilegal, peniruan identitas (<i>impersonation</i>), spam massal, atau pelanggaran hak cipta. Swink berhak membekukan atau menghapus halaman yang melanggar secara sepihak setelah laporan terverifikasi melalui <a href="/lapor">/lapor</a>.</p>

  <h3>4. Nama Panggung (Slug), Domain &amp; Paket</h3>
  <ul>
    <li>Slug publik baru terdiri dari 3–24 karakter (<code>a-z</code>, <code>0-9</code>, <code>-</code>) dan wajib diawali serta diakhiri huruf atau angka; nama sistem tertentu dicadangkan.</li>
    <li>Pengguna <code>swink.free</code> dapat menerbitkan satu halaman dengan maksimal tiga layar dan watermark selama fitur Free tersedia. Unggahan media dan AI Builder tidak termasuk.</li>
    <li>Fitur berbayar (<code>swink.xrv</code> / <code>swink.xlv</code>) mencakup penambahan layar, kanvas kustom dan penghapusan watermark. Domain sendiri masih direncanakan.</li>
    <li>Pembayaran QRIS langganan dilakukan manual melalui kanal yang berstatus Aktif. Periksa nama merchant dan nominal pada halaman Bayar. Bukti pembayaran bukan aktivasi otomatis; transaksi harus dicocokkan dengan catatan penerimaan merchant. Satu periode akses berbayar berlaku 30 hari setelah konfirmasi; perpanjangan memerlukan pembayaran dan konfirmasi baru. Jika ada transaksi bermasalah, hubungi kontak resmi sebelum membayar ulang.</li>
  </ul>

  <h3>5. Pemandu AI &amp; Ketersediaan Layanan</h3>
  <p>Layanan Pemandu AI di <code>swink-ai.my.id</code> bersifat panduan interaktif dan tidak mengubah halamanmu tanpa persetujuanmu. Layanan disediakan sebagaimana adanya (<i>as-is</i>) dengan upaya terbaik menjaga keandalan dan kecepatan.</p>

  <h3>6. Kontak Resmi</h3>
  <p>Hubungi <a href="mailto:clubsnight.id@gmail.com">clubsnight.id@gmail.com</a> atau gunakan halaman <a href="/lapor">Laporkan Halaman</a> untuk pertanyaan hukum dan moderasi.</p>
</section>`
  };
}

function reportPage(): PageMeta {
  return {
    path: "/lapor",
    title: "Laporkan Halaman",
    description: "Laporkan halaman swink.my.id yang terindikasi phishing, penipuan, spam, atau pelanggaran hak cipta.",
    activeNav: "/lapor",
    noindex: true,
    body: `<section class="center-sec">
  <span class="eyebrow">${iconSvg("shield")} Keamanan &amp; Moderasi</span>
  <h1>Laporkan halaman <span class="grad-text">bermasalah</span>.</h1>
  <p class="sub">Bantu jaga ekosistem Swink tetap aman dari phishing, penipuan, dan spam. Formulir ini saat ini mencatat laporan secara lokal hingga endpoint moderasi server aktif.</p>
  <div class="form" id="reportForm">
    <label for="repSlug">Slug atau alamat halaman</label>
    <input id="repSlug" type="text" placeholder="contoh: namapanggung" maxlength="64">
    <label for="repReason">Kategori pelanggaran</label>
    <select id="repReason">
      <option value="phishing">Phishing / penipuan / malware</option>
      <option value="impersonation">Peniruan identitas kreator</option>
      <option value="illegal">Konten ilegal / judi / spam</option>
      <option value="copyright">Pelanggaran hak cipta</option>
    </select>
    <label for="repDetail">Detail singkat (opsional)</label>
    <textarea id="repDetail" rows="3" maxlength="400" placeholder="Jelaskan tautan mana yang bermasalah..."></textarea>
    <div style="height:14px"></div>
    <button class="btn" id="repSend" type="button" style="width:100%;justify-content:center">Kirim Laporan</button>
    <div class="act-bar" style="margin-top:10px;justify-content:center">
      <button type="button" class="act-btn btn-back" data-web-back>${iconSvg("back")}<span>Kembali</span></button>
      <button type="button" class="act-btn btn-cancel" data-reset-form="reportForm">${iconSvg("cancel")}<span>Batal</span></button>
    </div>
    <div class="ok" id="repOk" hidden></div>
  </div>
</section>`
  };
}

function guidePage(): PageMeta {
  const blocks: Array<[string, string]> = [
    ["links", "Tombol tautan utama dengan jadwal tayang (showFrom / showUntil)."],
    ["gig-schedule", "Jadwal manggung DJ/musisi lengkap dengan kota & tiket."],
    ["mixtape", "Daftar set audio SoundCloud, Spotify, atau Mixcloud."],
    ["repo", "Repositori open source lengkap dengan bahasa & deskripsi."],
    ["code-snippet", "Cuplikan kode aman (di-escape otomatis saat render)."],
    ["video", "Sorotan video YouTube 16:9 tanpa embed berat."],
    ["live-schedule", "Jadwal stream harian per platform (YouTube, Discord, TikTok)."],
    ["donate", "Tautan dukungan & tip QRIS (Rencana backend)."],
    ["signup", "Formulir daftar fans privat tanpa dijual ke pihak ketiga."],
    ["media-kit", "Rate card & kontak manajemen resmi untuk kerja sama brand."]
  ];
  const sectionPresets: Array<[string, string]> = [
    ["1. Bento Abstrak Full (xrv+)", "Komposisi 6×3 asimetris (4×2 utama + 4 kartu pendukung)."],
    ["2. Editorial Magazine Full (xrv+)", "Banner lebar 6×1 di atas + kolom editorial & metrik."],
    ["3. Diagonal Collage Full (xrv+)", "Kolase silang 3×1 & 3×2 untuk foto, merch, atau lookbook."],
    ["4. Horizontal Full Niche (xrv+)", "Pita lanskap: flyer gig, repo + peta arsitektur, atau video 16:9."],
    ["5. Daftar Kartu Penuh (xrv+)", "Tumpukan kartu bersih untuk daftar cepat & mudah dibaca."],
    ["6. Kanvas Bebas 6×3 (xrv+)", "Seret urutan kotak & atur rasio lebar/tinggi terkunci tanpa eror."],
    ["7. Hero Landing Page + CTA Ganda (xrv+)", "Headline besar, sub-copy, tombol utama & sekunder untuk mulai landing page zero-coding."],
    ["8. FAQ Akordeon Interaktif (xrv+)", "Daftar pertanyaan umum yang bisa dibuka-tutup langsung oleh pengunjung."],
    ["9. Tabel Paket & Harga (xlv)", "Kartu perbandingan harga 2–3 paket lengkap dengan sorotan populer & tombol aksi."],
    ["10. Testimoni & Bukti Sosial (xlv)", "Kartu ulasan pelanggan/klien dengan rating bintang untuk membangun kepercayaan."],
    ["11. Formulir Lead & Booking (xlv)", "Blok konversi tanpa coding untuk pendaftaran, pre-order, atau permintaan brief."]
  ];

  return {
    path: "/panduan",
    title: "Panduan Penggunaan, Galeri & Routing Map",
    description: "Panduan lengkap Swink: cara pakai, perbandingan Plan Type, Galeri Model, Galeri Elemen, Galeri Kotak Section, dan Routing Map jalur domain otomatis.",
    activeNav: "/panduan",
    body: `<section id="mulai" data-story-sec>
  <span class="eyebrow">${iconSvg("book")} Panduan Lengkap swink.my.id</span>
  <h1>Semua komponen, paket, dan <span class="grad-text">jalur domain otomatis</span>.</h1>
  <p class="sub">Referensi cepat untuk memahami cara kerja Swink dari memilih panggung, menyusun kotak section, sampai halamanmu otomatis tayang tanpa campur tangan admin.</p>
  <div class="guide-grid">
    <div class="step-card" style="--c1:#ff3e8a;--c2:#8b5cf6"><span class="step-num">01</span><h3>Pilih Model &amp; Mode Layar</h3><p>Tentukan 1 dari 5 niche lalu pilih Mode Layar Penuh atau Ringkas (Minimalis) di Studio.</p></div>
    <div class="step-card" style="--c1:#8b5cf6;--c2:#22d3ee"><span class="step-num">02</span><h3>Isi Elemen &amp; Kotak Section</h3><p>Atur tautan berjadwal, ikon sosial, foto profil/sampul geser, dan isi tiap kotak section.</p></div>
    <div class="step-card" style="--c1:#22d3ee;--c2:#10b981"><span class="step-num">03</span><h3>Terbit Otomatis (Zero-Touch)</h3><p>Begitu kamu klik Terbitkan, skema JSON divalidasi otomatis dan halaman langsung aktif di alamatmu seperti Linktree.</p></div>
    <div class="step-card" style="--c1:#f59e0b;--c2:#ff3e8a"><span class="step-num">04</span><h3>Bagikan via Link &amp; QR SVG</h3><p>Pasang di bio IG/TikTok, unduh QR SVG tajam, atau gunakan pengalihan HTTPS dari domain yang sudah kamu miliki.</p></div>
  </div>
</section>

<section id="plan-type" data-story-sec>
  <span class="eyebrow">${iconSvg("gem")} Plan Type</span>
  <h2>Tiga tingkat panggung: <span class="grad-text">free, xrv, dan xlv</span>.</h2>
  <div class="plans-grid">${PLANS.map(
    (p) => `<article class="bento-card plan-card${p.featured ? " featured" : ""}" style="--c1:${p.c1};--c2:${p.c2}">
      <div class="bento-head"><span class="bento-tag">${escapeHtml(p.screenLabel)}</span><span class="st${p.id === "free" ? " ok" : ""}">${escapeHtml(p.badge)}</span></div>
      <h3>${escapeHtml(p.name)}</h3>
      <p>${escapeHtml(p.tagline)}</p>
      <ul class="plan-list">${p.benefits.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
    </article>`
  ).join("")}</div>
</section>

<section id="galeri-model" data-story-sec>
  <span class="eyebrow">${iconSvg("layers")} Galeri Model Panggung</span>
  <h2>Lima model niche + <span class="grad-text">2 mode layar</span>.</h2>
  <p class="sub">Setiap model bisa dijalankan dalam Mode Layar Penuh (scroll-snap) atau Mode Ringkas (tidak full, minimalis).</p>
  <div class="bento-grid">${NICHES.map(
    (n) => `<article class="bento-card span-4" style="--c1:${n.c1};--c2:${n.c2}">
      <div class="bento-head"><span class="bento-tag">${iconSvg(({dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"} as const)[n.key])} ${escapeHtml(n.shortName)}</span></div>
      <h3>${escapeHtml(n.name)}</h3>
      <p>${escapeHtml(n.description)}</p>
      <div class="actions" style="margin-top:auto">
        <a class="btn o" href="/template/${n.slug}">Pratinjau</a>
        <a class="btn" href="/studio?plan=xrv&niche=${n.key}">Pakai di Studio</a>
      </div>
    </article>`
  ).join("")}</div>
</section>

<section id="galeri-elemen" data-story-sec>
  <span class="eyebrow">${iconSvg("layers")} Galeri Elemen &amp; 10 Blok Baku</span>
  <h2>Elemen siap pakai yang bisa dipasang di panggungmu.</h2>
  <p class="sub">Selain 10 blok utama di bawah, Layar 1 juga mendukung Baris Ikon Sosial (IG, TT, YT, X, SP, GH), Jadwal Tayang Tautan, Impor Linktree, QR Code SVG, dan Ekspor JSON v1.</p>
  <div class="bento-grid">${blocks
    .map(
      ([id, desc]) => `<article class="bento-card span-6" style="--c1:#22d3ee;--c2:#8b5cf6">
        <div class="bento-head"><span class="bento-tag">${id}</span></div>
        <p style="margin:0">${escapeHtml(desc)}</p>
      </article>`
    )
    .join("")}</div>
</section>

<section id="galeri-kotak" data-story-sec>
  <span class="eyebrow">${iconSvg("layers")} Galeri Kotak Section &amp; Pembungkus</span>
  <h2>6 Preset Tata Letak + <span class="grad-text">5 Gaya Pembungkus</span>.</h2>
  <p class="sub">Pilih pembungkus <b>Kosong (Tanpa Kotak)</b>, <b>Solid Matte (Tanpa Glass)</b>, <b>Kaca Halus</b>, <b>Kaca Neon Glow</b>, atau <b>Garis Putus Minimal</b> di Studio.</p>
  <div class="bento-grid">${sectionPresets
    .map(
      ([title, desc]) => `<article class="bento-card span-4" style="--c1:#ff3e8a;--c2:#8b5cf6">
        <h3 style="margin:0;font-size:17px">${escapeHtml(title)}</h3>
        <p style="margin:0">${escapeHtml(desc)}</p>
      </article>`
    )
    .join("")}</div>
</section>

<section id="routing-map" data-story-sec>
  <span class="eyebrow">${iconSvg("globe")} Routing Map &amp; Jalur Domain Otomatis</span>
  <h2>Dua jalur domain, <span class="grad-text">aktif otomatis tanpa campur tangan admin</span>.</h2>
  <p class="sub">Sama seperti Linktree: begitu pengguna menyimpan &amp; menerbitkan halaman di Studio, sistem langsung memvalidasi skema dan menayangkan halaman di server tepi dalam hitungan detik.</p>
  <div class="bento-grid">
    <article class="bento-card span-6" style="--c1:#10b981;--c2:#22d3ee">
      <div class="bento-head"><span class="bento-tag">Jalur 1 · Menumpang Domain swink.my.id (Gratis)</span><span class="st ok">Otomatis</span></div>
      <h3>Path Kanonik + Subdomain Langsung</h3>
      <p>Pengguna baru memilih handle unik (3–24 karakter, diawali dan diakhiri huruf atau angka). Tanpa konfigurasi DNS apa pun, dua alamat langsung hidup otomatis:</p>
      <div class="route-url">1) https://swink.my.id/{slug}  → Halaman Utama (200 OK)<br>2) https://{slug}.swink.my.id  → Halaman Langsung (200 OK, kanonik tetap path utama)<br>3) https://swink.my.id/{slug-lama} → 301 bila alias tersedia</div>
    </article>
    <article class="bento-card span-6" style="--c1:#ff3e8a;--c2:#8b5cf6">
      <div class="bento-head"><span class="bento-tag">Jalur 2 · Domain Pendukung &amp; Domain Sendiri (xrv / xlv)</span><span class="st">Auto-CNAME · Rencana</span></div>
      <h3>Jalur Pro <code>swink-xrvlv.my.id</code> &amp; Custom Domain</h3>
      <p>Pengguna paket berbayar mendapat jalur khusus <code>swink-xrvlv.my.id</code> dan rencana koneksi domain pribadi dengan verifikasi kepemilikan serta HTTPS (belum tersedia). Layanan Pemandu AI berjalan terpisah di <code>swink-ai.my.id</code>.</p>
      <div class="route-url">Pro Hub: https://swink-xrvlv.my.id/{slug}<br>AI Guide: https://swink-ai.my.id<br>Domain sendiri: pemetaan langsung belum aktif</div>
    </article>
    <article class="bento-card span-12" style="--c1:#f59e0b;--c2:#22d3ee">
      <div class="bento-head"><span class="bento-tag">Alur Auto-Publish Mandiri (Zero-Touch)</span></div>
      <h3>Dari klik "Terbitkan" sampai live tanpa campur tangan pemilik situs</h3>
      <div class="arch-flow" style="font-size:12px;gap:8px;flex-wrap:wrap">
        <span class="arch-node">1. Studio Editor</span>→
        <span class="arch-node">2. Validasi JSON + Batas Paket</span>→
        <span class="arch-node">3. API Internal Bertanda Tangan</span>→
        <span class="arch-node">4. Cache Purge Otomatis</span>→
        <span class="arch-node">5. Live di swink.my.id/{slug} &amp; {slug}.swink.my.id</span>
      </div>
    </article>
  </div>
</section>

<section id="hosting-gratis" data-story-sec>
  <span class="eyebrow">${iconSvg("globe")} Domain &amp; Hosting Gratis · Arsitektur Nyata</span>
  <h2>Cara dapat <span class="grad-text">domain &amp; hosting gratis</span> + alur fluktuasi sistem.</h2>
  <p class="sub">Setiap landing page terbit pada paket aktif mendapatkan hosting tepi global plus dua alamat publik. Pilih skenario di bawah untuk menyimulasikan alur &amp; fluktuasi arsitektur nyatanya.</p>

  <div class="bento-grid" style="margin-bottom:24px">
    <article class="bento-card span-6" style="--c1:#10b981;--c2:#22d3ee">
      <div class="bento-head"><span class="bento-tag">Langkah 1 · Demo tanpa akun</span><span class="st ok">Demo Free</span></div>
      <h3>Domain &amp; Hosting Langsung Aktif</h3>
      <ul class="plan-list">
        <li>Login Google di <a href="/dashboard" style="color:var(--cyan)">/dashboard</a> lalu rakit halaman di <a href="/studio" style="color:var(--cyan)">/studio</a>.</li>
        <li>Klik <b>Terbitkan ke swink.my.id</b> — hosting statis + SSR global &amp; sertifikat HTTPS aktif otomatis.</li>
        <li>Paket aktif mendapat dua alamat: <code>swink.my.id/namamu</code> dan <code>namamu.swink.my.id</code>.</li>
      </ul>
    </article>
    <article class="bento-card span-6" style="--c1:#ff3e8a;--c2:#8b5cf6">
      <div class="bento-head"><span class="bento-tag">Langkah 2 · Hosting Gratis + Domain Pribadi</span><span class="st">swink.xrv / xlv</span></div>
      <h3>Domain pribadi (belum tersedia)</h3>
      <ul class="plan-list">
        <li>Punya domain sendiri (<code>.my.id</code>, <code>.com</code>, atau domain kampus/komunitas)? Tidak perlu beli hosting terpisah.</li>
        <li>Jika domainmu sudah aktif, kamu bisa membuat pengalihan HTTPS 301 melalui penyedia domainmu ke subdomain Swink. Ini bukan pemetaan domain langsung.</li>
        <li>Untuk pemetaan langsung, jangan ubah DNS atau CNAME sebelum dukungan hostname dan sertifikat TLS aktif. Biaya domain milikmu tetap tanggung jawabmu.</li>
      </ul>
    </article>
  </div>

  <div class="bento-card" id="archFlowchart" style="--c1:#22d3ee;--c2:#8b5cf6">
    <div class="bento-head">
      <span class="bento-tag">Flowchart Interaktif · Fluktuasi Arsitektur Nyata</span>
      <span class="st ok" id="flowLatency">~12 ms · Cache HIT</span>
    </div>
    <div class="tabs" id="flowScenarioTabs" role="tablist" aria-label="Pilih skenario alur arsitektur" style="margin:6px 0 14px">
      <button type="button" role="tab" class="on" data-flow="viral" style="--c1:#10b981;--c2:#22d3ee">1. Trafik Viral (Cache HIT)</button>
      <button type="button" role="tab" data-flow="miss" style="--c1:#22d3ee;--c2:#8b5cf6">2. Kunjungan Pertama (Cache MISS)</button>
      <button type="button" role="tab" data-flow="publish" style="--c1:#ff3e8a;--c2:#8b5cf6">3. Kreator Terbitkan (Auto-Publish)</button>
      <button type="button" role="tab" data-flow="cname" style="--c1:#f59e0b;--c2:#ff3e8a">4. Domain Sendiri (CNAME Live)</button>
    </div>

    <div class="fc-diagram" id="fcDiagram" role="group" aria-label="Diagram alur arsitektur Swink">
      <button type="button" class="fc-node on" data-node="client"><b>1. Pengunjung / Kreator</b><small>HP IG/TikTok · Desktop</small></button>
      <span class="fc-arrow" data-edge="1">→</span>
      <button type="button" class="fc-node on" data-node="dns"><b>2. DNS &amp; SSL Otomatis</b><small>swink.my.id / CNAME</small></button>
      <span class="fc-arrow" data-edge="2">→</span>
      <button type="button" class="fc-node on" data-node="edge"><b>3. Server Tepi &amp; Cache</b><small>SSR &lt; 100 KB · Purge</small></button>
      <span class="fc-arrow" data-edge="3">→</span>
      <button type="button" class="fc-node" data-node="db"><b>4. Database &amp; Media</b><small>Dokumen JSON · Gambar</small></button>
      <span class="fc-arrow" data-edge="4">→</span>
      <button type="button" class="fc-node" data-node="api"><b>5. API Backend &amp; Auth</b><small>OAuth · HMAC · AI</small></button>
    </div>

    <div class="blk-inspector" style="margin-top:14px">
      <div style="font-size:14px;color:var(--ink)"><b id="flowTitle">Trafik Viral / Normal (Cache HIT · ~12 ms)</b></div>
      <p id="flowSummary" style="margin:6px 0 8px;font-size:13.5px;color:var(--mut);line-height:1.55">Saat link bio mendadak viral (ribuan klik per menit), 95%+ permintaan dijawab langsung oleh Cache Server Tepi tanpa menyentuh database maupun API backend. Hosting tetap gratis, stabil, dan instan di browser IG/TikTok.</p>
      <div class="note" id="flowNodeDetail" style="margin:0;color:var(--cyan)">Ketuk kotak node mana saja di diagram di atas untuk melihat peran &amp; ketahanannya terhadap fluktuasi trafik.</div>
    </div>
  </div>
</section>`
  };
}

function dashboardPage(): PageMeta {
  return {
    path: "/dashboard",
    title: "Dashboard Kreator",
    description: "Kelola panggung terbit, pantau statistik klik 7 hari, ekspor fans CSV, lihat dua alamat publik, dan atur paket Swink.",
    activeNav: "/dashboard",
    noindex: true,
    body: `<section id="dashboardRoot">
  <span class="eyebrow">${iconSvg("sliders")} Dashboard Kreator Real-Time</span>
  <h1>Kelola panggung &amp; <span class="grad-text">domainmu</span>.</h1>
  <div class="bento-card" id="dashAuthCard" style="--c1:#22d3ee;--c2:#8b5cf6;margin-bottom:24px">
    <div class="bento-head"><span class="bento-tag" id="dashPlanBadge">Memuat sesi...</span><span class="st" id="dashBillingMode">Mode Billing</span></div>
    <p id="dashUserLine" style="margin:0">Memeriksa sesi login Google...</p>
    <div class="act-bar" style="margin-top:8px">
      <a class="btn" href="/auth/google" id="dashLoginBtn" hidden>${iconSvg("rocket")}<span>Login Google</span></a>
      <a class="btn" href="/studio" id="dashStudioBtn" hidden>${iconSvg("sliders")}<span>Buka Studio</span></a>
      <a class="btn o" href="/dev/" id="dashDevBtn" hidden>${iconSvg("sliders")}<span>Panel Developer</span></a>
      <button type="button" class="act-btn btn-cancel" id="dashLogoutBtn" hidden>${iconSvg("close")}<span>Keluar</span></button>
    </div>
  </div>

  <div class="bento-grid" id="dashPanels" hidden>
    <article class="bento-card span-12" style="--c1:#ff3e8a;--c2:#8b5cf6">
      <div class="bento-head"><span class="bento-tag">Panggung Terbit &amp; Analitik 7 Hari</span></div>
      <div id="dashPagesList" style="display:grid;gap:10px"></div>
      <p class="note" id="dashPageStatus" role="status"></p>
    </article>

    <article class="bento-card span-12" id="dashDraftsPanel" hidden style="--c1:#8b5cf6;--c2:#22d3ee">
      <div class="bento-head"><span class="bento-tag">Draf privat (belum terbit)</span></div>
      <div id="dashDraftsList" style="display:grid;gap:10px"></div>
      <p class="note" id="dashDraftsStatus" role="status"></p>
    </article>

    <article class="bento-card span-6" id="dashDomainPanel" hidden style="--c1:#10b981;--c2:#22d3ee">
      <div class="bento-head"><span class="bento-tag">Alamat dan domain</span></div>
      <h3>Alamat bawaan gratis</h3>
      <p style="margin:0">Setiap panggung terbit mendapat dua alamat langsung: swink.my.id/namamu dan namamu.swink.my.id (nama yang valid sebagai subdomain). Batas panggung dan watermark mengikuti paketmu.</p>
      <details><summary>Sudah punya domain sendiri?</summary><p>Atur pengalihan HTTPS 301 melalui penyedia domainmu ke alamat Swink. Pengunjung akan berpindah ke alamat Swink. Jika penyedia domainmu mendukung pengalihan URL pada paket gratis, gunakan aturan pengalihan HTTPS 301 sesuai kuotanya. Biaya domain yang kamu miliki tetap tanggung jawabmu. Ini bukan CNAME atau pemetaan langsung.</p></details>
      <div id="dashDirectDomain" hidden>
      <h3>Domain pribadi XRV/XLV · belum tersedia</h3>
      <p style="margin:0">Pemetaan dengan alamat pribadi tetap tampil membutuhkan verifikasi kepemilikan dan HTTPS. Jangan ubah DNS sebelum fitur ini tersedia.</p>
      <div class="row2">
        <input disabled id="domSlug" type="text" placeholder="Slug panggung (mis. djnova)" maxlength="24">
        <input disabled id="domHost" type="text" placeholder="namamu.com" maxlength="120">
      </div>
      <button disabled type="button" class="btn" id="verifyDomBtn" style="justify-content:center">Belum tersedia</button>
      <div class="note" id="domResult" style="margin:0"></div>
      <div id="dashDomainsList" style="display:grid;gap:8px;margin-top:6px"></div>
      </div>
    </article>

    <article class="bento-card span-6" style="--c1:#f59e0b;--c2:#ec4899">
      <div class="bento-head"><span class="bento-tag">Upgrade Paket &amp; Billing</span><span class="st" id="billBadge">Memeriksa</span></div>
      <h3>Aktifkan swink.xrv atau swink.xlv</h3>
      <p id="billDesc" style="margin:0">Memeriksa ketersediaan pembayaran. Demo tetap tersedia tanpa transaksi.</p>
      <div class="act-bar">
        <button type="button" class="btn" data-upgrade="xrv" disabled>Upgrade ke swink.xrv (2/5 Zero-Coding)</button>
        <button type="button" class="btn o" data-upgrade="xlv" disabled>Upgrade ke swink.xlv (5/5 Penuh)</button>
        <a class="act-btn btn-cancel" href="/studio">Lihat demo gratis</a>
      </div>
      <div class="note" id="billResult" style="margin:0"></div>
      <h4>Riwayat pembayaran</h4>
      <div id="billHistory" aria-live="polite" class="note">Memuat riwayat pembayaran...</div>
    </article>
  </div>
</section>`
  };
}

export function getAllPages(): PageMeta[] {
  return [
    homePage(),
    templateIndexPage(),
    ...NICHES.map(nichePage),
    ...NICHES.map(classicPreviewPage),
    featuresPage(),
    studioPage(),
    dashboardPage(),
    guidePage(),
    articlePage(),
    pricingPage(),
    payPage(),
    signupPage(),
    privacyPage(),
    termsPage(),
    reportPage()
  ];
}
