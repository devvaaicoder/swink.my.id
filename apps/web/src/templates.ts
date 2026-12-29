import type { NicheKey } from "./data.js";
import { iconSvg, type IconName } from "./icons.js";

export const NICHE_THEMES: Record<NicheKey, string> = {
  dj: "--tb:#0a0618;--ti:#fff;--ta:#ff2fa3;--tai:#fff;--tr:999px;--cr:20px",
  dev: "--tb:#070b10;--ti:#e6edf3;--ta:#3ddc97;--tai:#07120e;--tr:8px;--cr:6px;--tf:ui-monospace,SFMono-Regular,Menlo,monospace",
  yt: "--tb:#160d10;--ti:#fff7f5;--ta:#ff4b3e;--tai:#fff;--tr:12px;--cr:13px",
  sm: "--tb:#190e26;--ti:#faf5ff;--ta:#ff7aa5;--tai:#1c0f2b;--tr:999px;--cr:22px",
  gm: "--tb:#09061a;--ti:#f7f9ff;--ta:#2be6ff;--tai:#06121d;--tr:10px;--cr:13px",
  apartment: "--tb:#071b2c;--ti:#f7fbff;--ta:#f3b63f;--tai:#102338;--tr:16px;--cr:16px"
};

/**
 * 5 template dengan variasi nyata dari fitur Studio:
 * - dj:  Layar Penuh (scr-snap) + Aurora Mesh + Kaca Neon (teatrikal/kaya)
 * - dev: Ringkas/Tidak Full (scr-flow) + Emerald Borealis Silk + Pembungkus Kosong (minimalis murni)
 * - yt:  Ringkas/Tidak Full (scr-flow) + Cinema Sunset + Solid Matte tanpa glass
 * - sm:  Layar Penuh (scr-snap) + Velvet Rose Silk + Solid Matte tanpa glass
 * - gm:  Layar Penuh (scr-snap) + Cyber Prism Horizon + Solid Matte tanpa glass
 */
export const NICHE_CLASS: Record<NicheKey, string> = {
  dj: "scr scr-snap bg-aurora gl-neon",
  dev: "scr scr-flow bg-borealis gl-none",
  yt: "scr scr-flow bg-sunset gl-solid",
  sm: "scr scr-snap bg-silk gl-solid",
  gm: "scr scr-snap bg-prism gl-solid",
  apartment: "scr scr-flow bg-borealis gl-neon"
};

const permanentSection1 = (
  nicheIcon: IconName,
  name: string,
  handle: string,
  bio: string,
  socials: string[],
  links: [string, string, string],
  coverGrad: string,
  modeNote: string
) => {
  const sampleKey: NicheKey = ({headphones:"dj",code:"dev",video:"yt",spark:"sm",gamepad:"gm",building:"apartment"} as Record<string,NicheKey>)[nicheIcon] || "dj";
  return `<section class="slide slide-1" data-slide="0">
  <div class="cover-modern sample-cover" style="background:${coverGrad}"><img src="/assets/niche-${sampleKey}.svg" width="640" height="320" alt="" decoding="async"></div>
  <div class="av"><img src="/assets/niche-${sampleKey}.svg" alt="Avatar contoh ${name}" width="84" height="84" decoding="async"></div>
  <h3>${name}</h3>
  <div class="handle-pill">@${handle}</div>
  <p class="s-sub">${bio}</p>
  <div class="social-row">${socials.map((s) => `<a class="soc-btn" href="#daftar" data-noop>${s}</a>`).join("")}</div>
  <div style="width:100%;margin-top:4px">
    <a class="pb" href="#daftar" data-noop>${links[0]}</a>
    <a class="pb" href="#daftar" data-noop>${links[1]}</a>
    <a class="pb o" href="#daftar" data-noop>${links[2]}</a>
  </div>
  <div class="hint" style="margin-top:auto">${modeNote}</div>
</section>`;
};

// Illustrative assets use the editable Studio tile-image mechanism, not custom
// decorative widgets. Creators can replace these with their own uploaded photo.
const tileImage = (key:NicheKey) => `style="background-image:url('/assets/niche-${key}.svg')"`;

export function renderNicheInner(key: NicheKey): string {
  switch (key) {
    case "dj":
      return `${permanentSection1(
        "headphones",
        "DJ Nova",
        "djnova",
        "Techno & house · Jakarta. Jadwal gig, mixtape, dan booking panggung.",
        ["IG", "SP", "YT", "TT"],
        ["Beli tiket malam ini", "Dengar Mixtape Vol.3", "Booking acara & EO"],
        "linear-gradient(125deg,#ff2fa3,#6d28d9 60%,#0ea5e9)",
        "Layar Penuh 1/5 · Aurora + Neon · geser ↓"
      )}
<section class="slide" data-slide="1">
  <span class="slide-tag">Layar 2 · DJ Showcase (xrv+)</span>
  <h3>Midnight Frequency</h3>
  <div class="studio-dj-deck vinyl" aria-label="Contoh showcase vinyl Studio"><div class="studio-disc"><div class="disc-label">NOVA</div></div></div>
  <div class="m-card m-accent"><b>Where Bass Meets Stage</b><small>Techno &amp; house · 132 BPM · Set 58 menit.</small></div>
  <a class="pb" href="#daftar" data-noop>Dengar Mixtape Vol.3</a>
  <div class="hint">Layar 2/5 · geser ↓</div>
</section>
<section class="slide" data-slide="2">
  <span class="slide-tag">Layar 3 · Teks 3D + Foto Kotak (xrv+)</span>
  <h3>Lineup &amp; Mixtape</h3>
  <div class="studio-shape design-stage-3d">
    <div class="m-card m-accent"><div class="m-md"><b>DJ NOVA</b><small>Preset Teks 3D Statis · bisa edit teks di Studio</small></div></div>
    <div class="m-card has-img sample-tile" ${tileImage("dj")}><div class="m-md"><b>Midnight Frequency Vol.3</b><small>58 menit · Techno &amp; House · SoundCloud</small></div></div>
    <div class="h-scroll">
      <div class="m-card"><b>${iconSvg("headphones")} Neon Warehouse · 12 DES</b><small>Jakarta · 22.00 · Tiket Early Bird</small></div>
      <div class="m-card"><b>${iconSvg("headphones")} Rooftop Sessions · 19 DES</b><small>Bandung · 21.00 · Guest List</small></div>
    </div>
    <div class="m-card"><b>Booking &amp; Guest List</b><small>Temukan jadwal, informasi tiket dan kontak di tautan profil.</small></div>
  </div>
  <div class="hint">geser ↓</div>
</section>
<section class="slide" data-slide="3">
  <span class="slide-tag">Layar 4 · Bento Abstrak (xrv+)</span>
  <h3>Jadwal &amp; Mixtape</h3>
  <div class="bento-full bf-mosaic">
    <div class="m-card m-accent t1 has-img sample-tile" ${tileImage("dj")}><span class="slide-tag" style="margin:0">Next Gig</span><div class="m-md"><b>Neon Warehouse</b><small><strong>12 Des · 22.00 WIB</strong> di Warehouse 9 Jakarta. <em>Early entry</em> tersedia.</small></div></div>
    <div class="m-card t2"><div class="m-num">58m</div><small>Vol.3 Set</small></div>
    <div class="m-card t3"><div class="m-num">132</div><small>BPM Avg</small></div>
    <div class="m-card t4"><div class="m-num">3</div><small>Kota Tour</small></div>
    <div class="m-card t5"><div class="m-md"><b>Midnight Frequency</b><small>Dengar di <code>SoundCloud</code> &amp; <code>Spotify</code>.</small></div></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">geser ↓</div>
</section>
<section class="slide" data-slide="4">
  <span class="slide-tag">Layar 5 · Footer kontak (xrv+)</span>
  <h3>Request &amp; Booking</h3>
  <div class="m-foot-grid">
    <div class="m-card m-accent"><b>Request Lagu &amp; Guest List</b><small>Hubungi DJ lewat tautan profil untuk request track atau guest list.</small></div>
    <a class="pb" href="#daftar" data-noop style="margin:0">Masuk Guest List WhatsApp</a>
    <a class="pb o" href="#daftar" data-noop style="margin:0">Booking untuk Klub &amp; EO</a>
  </div>
  <div class="foot-brand-subtle">powered quietly by swink · djnova</div>
</section>`;

    case "dev":
      return `${permanentSection1(
        "code",
        "rizky.dev",
        "rizkydev",
        "Rust, TypeScript, Go · Membangun developer tools cepat & open source.",
        ["GH", "X", "YT"],
        ["GitHub Repositories", "Baca Tulisan Teknis", "Sponsor Open Source"],
        "linear-gradient(125deg,#10b981,#06b6d4 52%,#0f172a)",
        "Mode Ringkas · Pembungkus Kosong"
      )}
<section class="slide" data-slide="1">
  <span class="slide-tag">Ringkas · Tanpa Pembungkus Kotak</span>
  <h3>Fokus Engineering</h3>
  <div class="m-gal">
    <div class="m-card m-accent"><div class="m-md"><b>Systems &amp; Web Tooling</b><small>Fokus pada <strong>zero-bloat runtime</strong>, parser <code>Rust</code>, dan UI aksesibel.</small></div></div>
    <div class="m-split-row">
      <div class="m-card"><div class="m-num">2.4k</div><small>GitHub Stars</small></div>
      <div class="m-card"><div class="m-num">&lt;1ms</div><small>Cold Start</small></div>
    </div>
    <div class="m-card"><div class="m-md"><b>Stack Utama</b><small><code>Rust</code> · <code>TypeScript</code> · <code>Go</code> · <code>SQLite</code></small></div></div>
  </div>
</section>
<section class="slide" data-slide="2">
  <span class="slide-tag">Horizontal Repo &amp; Peta Arsitektur</span>
  <h3>Projects Open Source</h3>
  <div class="bf-horiz">
    <div class="m-card m-accent has-img sample-tile" ${tileImage("dev")}><div class="m-md"><b>nimbus · Monorepo Bundler</b><small>Build <strong>10x lebih cepat</strong> · <code>cargo install nimbus</code></small></div></div>
    <div class="h-scroll">
      <div class="m-card"><b>⚛️ gotenks-ui · ★ 840</b><small>Komponen React ringan &amp; aksesibel.</small></div>
      <div class="m-card"><b>🦀 crabline · ★ 95</b><small>CLI kecil perapi log produksi.</small></div>
    </div>
    <div class="studio-shape design-flowchart"><div class="m-card"><b>Web</b><small>Interface</small></div><div class="m-card"><b>Edge</b><small>Routing &amp; cache</small></div><div class="m-card"><b>API</b><small>Validasi dan data</small></div></div>
  </div>
</section>
<section class="slide" data-slide="3">
  <span class="slide-tag">Tulisan &amp; Newsletter</span>
  <div class="m-card m-accent"><div class="m-md"><b>Parser 10x Lebih Cepat dengan Rust</b><small><em>8 menit baca</em> · optimasi memori &amp; SIMD.</small></div></div>
  <a class="pb" href="#daftar" data-noop style="margin:6px 0 0">Langganan Catatan Mingguan</a>
  <div class="foot-brand-subtle">powered quietly by swink · rizkydev</div>
</section>`;

    case "yt":
      return `${permanentSection1(
        "video",
        "Sasa Vlog",
        "sasavlog",
        "Jalan-jalan & kuliner seru tiap Kamis 19.00 WIB.",
        ["YT", "IG", "TT"],
        ["Subscribe di YouTube", "Tonton Video Terbaru", "Merch & Kontak Sponsor"],
        "linear-gradient(125deg,#ff4b3e,#ff8c42 56%,#2b1418)",
        "Mode Ringkas · Solid Matte"
      )}
<section class="slide" data-slide="1">
  <span class="slide-tag">Ringkas · Pembungkus Solid Matte</span>
  <h3>Episode Terbaru</h3>
  <div class="m-card m-accent has-img sample-tile" ${tileImage("yt")}><div class="m-md"><b>${iconSvg("video")} 24 Jam Keliling Bandung · 12:40</b><small>Street food, hidden gem kopi, dan rute jalan kaki seharian · <strong>48 rb tayangan</strong>.</small></div></div>
  <div class="h-scroll" style="height:auto">
    <div class="m-card"><b>${iconSvg("video")} Review Kamera Murah</b><small>09:15 · 31 rb tayangan</small></div>
    <div class="m-card"><b>${iconSvg("video")} Edit Video di HP</b><small>11:02 · 62 rb tayangan</small></div>
  </div>
</section>
<section class="slide" data-slide="2">
  <span class="slide-tag">Merch &amp; Membership</span>
  <div class="m-bento">
    <div class="m-card m-hero m-accent"><div class="m-md"><b>Official Merch · Kode <code>SASA10</code></b><small>Kaos &amp; tas kamera edisi perjalanan, potongan 10% penonton channel.</small></div></div>
    <div class="m-card"><div class="m-num">15rb</div><small>Tier Fan</small></div>
    <div class="m-card"><div class="m-num">49rb</div><small>Supporter</small></div>
  </div>
</section>
<section class="slide" data-slide="3">
  <span class="slide-tag">Kerja Sama Brand</span>
  <div class="m-foot-grid">
    <div class="m-card"><b>Media Kit &amp; Rate Card</b><small>Demografi penonton, integrasi video, dan kontak manajemen resmi.</small></div>
    <a class="pb" href="#daftar" data-noop style="margin:0">Hubungi Manajemen</a>
  </div>
  <div class="foot-brand-subtle">powered quietly by swink · sasavlog</div>
</section>`;

    case "sm":
      return `${permanentSection1(
        "spark",
        "dinda.id",
        "dindaid",
        "Kuliner, OOTD, dan rekomendasi produk lokal tiap hari.",
        ["TT", "IG", "YT"],
        ["Ikuti di TikTok", "Produk & Kode DINDA10", "Media Kit & Kolaborasi"],
        "linear-gradient(125deg,#ff7aa5,#a855f7 58%,#2d164a)",
        "Layar Penuh 1/5 · Solid Matte · geser ↓"
      )}
<section class="slide" data-slide="1">
  <span class="slide-tag">Layar 2 · Bento Solid Matte</span>
  <h3>Sorotan &amp; Kode Promo</h3>
  <div class="bento-full bf-mosaic">
    <div class="m-card m-accent t1 has-img sample-tile" ${tileImage("sm")}><span class="slide-tag" style="margin:0">Favorit Bulan Ini</span><div class="m-md"><b>Kode Promo <code>DINDA10</code></b><small>Berlaku untuk <strong>earphone, tripod mini, dan skincare lokal</strong> pilihan.</small></div></div>
    <div class="m-card t2"><div class="m-num">45rb</div><small>Avg Views</small></div>
    <div class="m-card t3"><div class="m-num">18–24</div><small>Usia Fans</small></div>
    <div class="m-card t4"><div class="m-num">JKT</div><small>&amp; BDG</small></div>
    <div class="m-card t5"><b>100% Review Jujur</b><small>Tautan afiliasi bertanda transparan.</small></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">Layar 2/5 · geser ↓</div>
</section>
<section class="slide" data-slide="2">
  <span class="slide-tag">Layar 3 · Horizontal Lookbook</span>
  <h3>Katalog Pilihan</h3>
  <div class="bf-horiz">
    <div class="m-card m-accent has-img sample-tile" ${tileImage("sm")}><span class="slide-tag" style="margin:0">Afiliasi · Sponsored</span><div class="m-md"><b>${iconSvg("headphones")} Earphone Nirkabel · Rp389 rb</b><small>Dipakai harian saat edit Reels · potongan 10% kode <code>DINDA10</code>.</small></div></div>
    <div class="h-scroll">
      <div class="m-card"><b>📷 Tripod Mini · Rp129 rb</b><small>Ringan masuk tas kecil.</small></div>
      <div class="m-card"><b>🧴 Serum Lokal · Rp99 rb</b><small>Review jujur 30 hari pemakaian.</small></div>
    </div>
    <div class="m-card" style="justify-content:center"><b>Konten &amp; Kolaborasi</b><small>Reels · Promo · Media Kit · Brand</small></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">geser ↓</div>
</section>
<section class="slide" data-slide="3">
  <span class="slide-tag">Layar 4 · Editorial Paket Brand</span>
  <h3>Paket Kerja Sama</h3>
  <div class="bento-full bf-editorial">
    <div class="m-card m-accent t1 has-img sample-tile" ${tileImage("sm")}><div class="m-md"><b>✦ Video Endorse 1x · mulai Rp1,5 jt</b><small>Durasi 30–60 detik, <em>1x revisi</em>, laporan insight 7 hari.</small></div></div>
    <div class="m-card t2"><div class="m-num">UGC</div><div class="m-md"><b>Rp800 rb</b><small>Tanpa posting akun.</small></div></div>
    <div class="m-card t3"><div class="m-md"><b>Review Produk · mulai Rp1 jt</b><small>Review jujur, produk dikirim lebih dulu.</small></div></div>
    <div class="m-card t4"><div class="m-num">3h</div><small>Turnaround</small></div>
    <div class="m-card t5"><div class="m-num">HD</div><small>9:16 Ready</small></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">geser ↓</div>
</section>
<section class="slide" data-slide="4">
  <span class="slide-tag">Layar 5 · Pro Footer Brand Kit</span>
  <h3>Kirim Brief Brand</h3>
  <div class="m-foot-grid">
    <div class="m-card m-accent"><b>Media Kit &amp; Rate Card</b><small>Pilih paket Endorse, UGC, atau Review lalu kirim brief langsung ke manajemen.</small></div>
    <a class="pb" href="#daftar" data-noop style="margin:0">Kirim Brief Kerja Sama</a>
    <a class="pb o" href="#daftar" data-noop style="margin:0">Unduh Media Kit PDF</a>
  </div>
  <div class="foot-brand-subtle">powered quietly by swink · dindaid</div>
</section>`;

    case "apartment":
      return `${permanentSection1(
        "building",
        "Nusa Residence",
        "nusaresidence",
        "Unit apartment siap huni · lokasi strategis · booking fleksibel.",
        ["WA", "IG", "MAP"],
        ["Lihat unit tersedia", "Cek promo hari ini", "Hubungi pengelola"],
        "linear-gradient(125deg,#0e5268,#071b2c 58%,#d9a441)",
        "Katalog unit · Banner promo · Stay & Transit terpisah"
      )}
<section class="slide" data-slide="1">
  <span class="slide-tag">Layar 2 · Banner Promo & Unit</span>
  <h3>Temukan unit yang cocok</h3>
  <div class="aptbanners">
    <div class="aptbanner"><b>Promo weekday</b><small>Diskon hingga 20% untuk booking Senin–Kamis.</small><a href="#daftar" data-noop>Lihat promo →</a></div>
    <div class="aptbanner"><b>Move-in ready</b><small>Unit furnished dengan Wi-Fi, smart lock, dan housekeeping.</small><a href="#daftar" data-noop>Eksplor unit →</a></div>
  </div>
  <div class="hint" style="margin-top:auto;text-align:center">Layar 2/5 · geser ↓</div>
</section>
<section class="slide" data-slide="2">
  <span class="slide-tag">Layar 3 · Katalog Stay</span>
  <h3>Unit & durasi fleksibel</h3>
  <div class="aptunits">
    <div class="aptunit"><div class="aptunithead"><div><b>Studio City View</b><small>📍 Jakarta Selatan · 👥 2 tamu</small></div><span class="apttype">STAY</span></div><small class="aptamenities">Smart lock · Wi-Fi · Kitchenette · Kolam</small><div class="aptprices"><div><small>3 jam</small><strong>Rp180.000</strong></div><div><small>6 jam</small><strong>Rp280.000</strong><em>Best value</em></div><div><small>9 jam</small><strong>Rp360.000</strong></div><div><small>12 jam</small><strong>Rp430.000</strong></div><div><small>24 jam</small><strong>Rp650.000</strong><em>Promo</em></div><div><small>harian</small><strong>Rp700.000</strong></div></div><a class="pb" href="#daftar" data-noop>Pilih unit</a></div>
    <div class="aptunit"><div class="aptunithead"><div><b>1BR Executive</b><small>📍 Jakarta Selatan · 👥 3 tamu</small></div><span class="apttype">STAY</span></div><small class="aptamenities">Balcony · Bathtub · Work desk · Parking</small><div class="aptprices"><div><small>3 jam</small><strong>Rp260.000</strong></div><div><small>6 jam</small><strong>Rp420.000</strong></div><div><small>9 jam</small><strong>Rp520.000</strong></div><div><small>12 jam</small><strong>Rp620.000</strong></div><div><small>24 jam</small><strong>Rp900.000</strong></div><div><small>harian</small><strong>Rp980.000</strong></div></div><a class="pb" href="#daftar" data-noop>Pilih unit</a></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">geser ↓</div>
</section>
<section class="slide" data-slide="3">
  <span class="slide-tag">Layar 4 · Transit terpisah</span>
  <h3>Transit bukan stay harian</h3>
  <div class="m-card m-accent has-img sample-tile" ${tileImage("apartment")}><b>Transit Studio</b><small>Untuk jeda singkat dekat bandara/stasiun. Form, aturan check-in, tarif, dan ketersediaan dikelola terpisah dari katalog Stay.</small></div>
  <div class="m-card"><b>Kontrol developer</b><small>Atur tema, foto, fasilitas, durasi, tarif, CTA booking, WhatsApp dan SEO melalui Studio.</small></div>
  <div class="hint" style="margin-top:auto;text-align:center">Layar 4/5 · geser ↓</div>
</section>
<section class="slide" data-slide="4">
  <span class="slide-tag">Layar 5 · Booking & Operasional</span>
  <h3>Siap dikonversi</h3>
  <div class="m-foot-grid"><a class="pb" href="#daftar" data-noop>Cek ketersediaan</a><a class="pb o" href="#daftar" data-noop>Booking via WhatsApp</a><div class="m-card m-accent"><b>Teknologi property-ready</b><small>Tautkan kontak pengelola dan tampilkan foto, tarif, durasi serta informasi booking.</small></div></div>
  <div class="foot-brand-subtle">powered quietly by swink · nusaresidence</div>
</section>`;

    case "gm":
      return `${permanentSection1(
        "gamepad",
        "KAIZENPLAY",
        "kaizenplay",
        "Open world, balapan, dan co-op. Live tiap malam pukul 20.00.",
        ["YT", "TT", "X"],
        ["Tonton Live Stream", "Dukung Stream", "Gabung Discord"],
        "linear-gradient(125deg,#2be6ff,#7c3aed 55%,#ff2fa3)",
        "Layar Penuh 1/5 · Cyber Prism + Solid · geser ↓"
      )}
<section class="slide" data-slide="1">
  <span class="slide-tag">Layar 2 · Countdown Acara</span>
  <h3>KAIZENPLAY</h3>
  <div class="stage-countdown"><small>Contoh jadwal 20.00 WIB</small><strong data-cd2>--:--:--</strong><span class="pb o">Tambahkan ke kalender (demo)</span></div>
  <div class="m-card m-accent has-img sample-tile" ${tileImage("gm")}><div class="m-md"><b>Live berikutnya · 20.00 WIB</b><small>YouTube &amp; Discord · Open world dan co-op.</small></div></div>
  <div class="studio-shape design-metrics">
    <div class="m-card"><b>20.00</b><small>Jadwal harian</small></div>
    <div class="m-card"><b>Komunitas</b><small>Gabung di Discord</small></div>
  </div>
  <a class="pb" href="#daftar" data-noop>Tonton live stream</a>
  <div class="hint" style="margin-top:auto;text-align:center">Layar 2/5 · geser ↓</div>
</section>
<section class="slide" data-slide="2">
  <span class="slide-tag">Layar 3 · Horizontal Clip &amp; Arena</span>
  <h3>Jadwal Live &amp; Game</h3>
  <div class="bf-horiz">
    <div class="m-card m-accent has-img sample-tile" ${tileImage("gm")}><span class="slide-tag" style="margin:0">Minggu Ini</span><div class="m-md"><b>${iconSvg("gamepad")} Open World Seri Utama</b><small><strong>Kam 20.00</strong> eksplorasi bebas + <strong>Jum 21.00</strong> Co-op bareng Discord.</small></div></div>
    <div class="h-scroll">
      <div class="m-card"><b>${iconSvg("gamepad")} Balapan Lawan Chat</b><small>Rab 19.30 · Pemenang dapat shoutout.</small></div>
      <div class="m-card"><b>🏆 Turnamen Komunitas</b><small>Sab 18.00 · Slot gratis di Discord.</small></div>
    </div>
    <div class="m-card" style="justify-content:center"><b>Live &amp; Komunitas</b><small>Jadwal · Tautan streaming · Discord</small></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">geser ↓</div>
</section>
<section class="slide" data-slide="3">
  <span class="slide-tag">Layar 4 · Bento Gear &amp; Kode (xrv+)</span>
  <h3>Setup &amp; Gear Stream</h3>
  <div class="bento-full bf-collage">
    <div class="m-card t1"><b>${iconSvg("headphones")} Headset</b><small>Rp549 rb · <code>KAIZEN10</code></small></div>
    <div class="m-card m-accent t2 has-img sample-tile" ${tileImage("gm")}><div class="m-num">10%</div><div class="m-md"><b>Kode <code>KAIZEN10</code></b><small>Berlaku untuk seluruh <em>gear setup</em> di etalase partner.</small></div></div>
    <div class="m-card t3"><div class="m-num">⌨️</div><div class="m-md"><b>Keyboard Mekanik</b><small>Rp799 rb · tactile switch untuk live malam.</small></div></div>
    <div class="m-card t4"><b>🖱️ Mouse</b><small>Rp329 rb · ultralight</small></div>
  </div>
  <div class="hint" style="margin-top:6px;text-align:center">geser ↓</div>
</section>
<section class="slide" data-slide="4">
  <span class="slide-tag">Layar 5 · Footer kontak (xrv+)</span>
  <h3>Dukung Stream &amp; Komunitas</h3>
  <div class="m-foot-grid">
    <div class="m-card m-accent"><b>Dukung Stream</b><small>Temukan tautan dukungan dan gabung mabar di server Discord.</small></div>
    <a class="pb" href="#daftar" data-noop style="margin:0">Gabung Server Discord</a>
    <div class="m-foot-links"><span>YouTube</span><span>TikTok</span><span>Discord</span><span>Klip</span></div>
  </div>
  <div class="foot-brand-subtle">powered quietly by swink · kaizenplay</div>
</section>`;
  }
}

export function renderPhoneMockup(key: NicheKey): string {
  return `<div class="phone"><div class="${NICHE_CLASS[key]}" data-niche="${key}" style="${NICHE_THEMES[key]}">${renderNicheInner(key)}</div></div>`;
}

export function renderStageCanvas(key: NicheKey, kind: "monitor" | "tablet" | "phone" | "full"): string {
  return `<div class="${NICHE_CLASS[key]} stage-canvas stage-${kind}" data-niche="${key}" data-classic-preview style="${NICHE_THEMES[key]}">${renderNicheInner(key)}</div>`;
}
