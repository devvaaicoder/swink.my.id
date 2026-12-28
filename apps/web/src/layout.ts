import { NICHES, ORIGIN } from "./data.js";
import { iconSvg, type IconName } from "./icons.js";

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  activeNav: string;
  activeNicheSlug?: string;
  noindex?: boolean;
  body: string;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

const NICHE_ICONS: Record<string, IconName> = {dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"};

const NAV_ITEMS: Array<{ href: string; label: string; icon: IconName; c1: string; c2: string }> = [
  { href: "/", label: "Beranda", icon: "home", c1: "#ff3e8a", c2: "#8b5cf6" },
  { href: "/template", label: "Panggung Template", icon: "layers", c1: "#8b5cf6", c2: "#22d3ee" },
  { href: "/studio", label: "Studio Editor", icon: "sliders", c1: "#22d3ee", c2: "#10b981" },
  { href: "/dashboard", label: "Dashboard Kreator", icon: "gem", c1: "#10b981", c2: "#22d3ee" },
  { href: "/fitur", label: "Fitur & Status", icon: "bolt", c1: "#f59e0b", c2: "#ff3e8a" },
  { href: "/artikel", label: "Cerita & Banding", icon: "book", c1: "#ec4899", c2: "#fb923c" },
  { href: "/harga", label: "Paket & Harga", icon: "gem", c1: "#6366f1", c2: "#ec4899" },
  { href: "/daftar", label: "Masuk / Daftar", icon: "rocket", c1: "#10b981", c2: "#3b82f6" }
];

export function renderLayout(page: PageMeta): string {
  const canonical = `${ORIGIN}${page.path === "/" ? "/" : page.path}`;
  const fullTitle = `${page.title} | Swink`;

  const navHtml = NAV_ITEMS.map(
    (item) =>
      `<a class="sb-link${page.activeNav === item.href ? " on" : ""}" style="--c1:${item.c1};--c2:${item.c2}" href="${item.href}"${page.activeNav === item.href ? ' aria-current="page"' : ""}><span class="ic" aria-hidden="true">${iconSvg(item.icon)}</span><span>${escapeHtml(item.label)}</span></a>`
  ).join("");

  const nicheChips = NICHES.map(
    (n) =>
      `<a class="sb-chip${page.activeNicheSlug === n.slug ? " on" : ""}" style="--c1:${n.c1};--c2:${n.c2}" href="/template/${n.slug}"${page.activeNicheSlug === n.slug ? ' aria-current="page"' : ""}>${iconSvg(NICHE_ICONS[n.key] || "layers")} <span>${escapeHtml(n.shortName)}</span></a>`
  ).join("");

  const ogImage = `${ORIGIN}/og-image.png`;
  const jsonLd =
    page.path === "/"
      ? `\n<script type="application/ld+json">${JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              name: "Swink",
              url: ORIGIN,
              logo: `${ORIGIN}/apple-touch-icon.png`,
              sameAs: ["https://instagram.com/swink.my.id"]
            },
            {
              "@type": "WebSite",
              name: "Swink",
              url: ORIGIN,
              inLanguage: "id-ID",
              description: page.description
            }
          ]
        })}</script>`
      : "";

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(fullTitle)}</title>
<meta name="description" content="${escapeHtml(page.description)}">
<meta name="theme-color" content="#0b0720">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${page.noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta property="og:type" content="website">
<meta property="og:locale" content="id_ID">
<meta property="og:site_name" content="Swink">
<meta property="og:title" content="${escapeHtml(fullTitle)}">
<meta property="og:description" content="${escapeHtml(page.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Swink — Satu alamat bio. Enam panggung kreator.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(fullTitle)}">
<meta name="twitter:description" content="${escapeHtml(page.description)}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:image:alt" content="Swink — Satu alamat bio. Enam panggung kreator.">
<link rel="stylesheet" href="/styles.css">${jsonLd}
</head>
<body${page.path === "/" ? ' class="editorial-home sb-collapsed"' : ""}>
<div class="aurora" aria-hidden="true">
  <div class="blob b1"></div>
  <div class="blob b2"></div>
  <div class="blob b3"></div>
  <div class="blob b4"></div>
</div>
<div class="sb-backdrop" id="sbBg" aria-hidden="true"></div>
 ${page.path === "/" ? `<header class="top-bar editorial-nav" aria-label="Kontrol navigasi">
  <div class="ed-brand"><button class="sb-btn" id="sbToggle" type="button" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="sidebar">${iconSvg("menu")}</button><a class="logo" href="/">swink<b>.</b></a></div>
  <nav aria-label="Navigasi utama beranda"><a href="/template">Template</a><a href="/studio">Studio</a><a href="/harga">Paket</a><a href="/panduan">Panduan</a></nav>
  <a class="ed-nav-cta" href="/daftar">Masuk <span aria-hidden="true">↗</span></a>
</header>` : `<header class="top-bar" aria-label="Kontrol navigasi">
  <div class="top-left">
    <button class="sb-btn" id="sbToggle" type="button" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="sidebar">${iconSvg("menu")}<span>Menu</span></button>
    ${page.path !== "/" ? `<button class="act-btn btn-back" id="webBackBtn" data-web-back type="button" aria-label="Kembali ke halaman sebelumnya">${iconSvg("back")}<span>Kembali</span></button>` : ""}
  </div>
  <a class="logo" href="/">swink<b>.</b></a>
  <a class="sb-pill" href="/studio" aria-label="Studio Editor" style="text-decoration:none">${iconSvg("sliders")}<span>Studio</span></a>
</header>`}
<div class="shell">
  <aside class="sidebar" id="sidebar" aria-label="Navigasi utama">
    <div class="sb-brand">
      <a class="logo" href="/">swink<b>.</b></a>
      <button class="sb-close" id="sbClose" type="button" aria-label="Tutup sidebar">${iconSvg("close")}</button>
    </div>
    <nav class="sb-group" aria-label="Menu halaman">
      <div class="sb-label">Navigasi</div>
      ${navHtml}
    </nav>
    <nav class="sb-group" aria-label="Panduan & Galeri">
      <div class="sb-label">Panduan &amp; Galeri</div>
      <a class="sb-sublink${page.activeNav === "/panduan" ? " on" : ""}" href="/panduan#mulai">Panduan Penggunaan</a>
      <a class="sb-sublink" href="/panduan#plan-type">Plan Type (free / xrv / xlv)</a>
      <a class="sb-sublink" href="/panduan#galeri-model">Galeri Model Panggung</a>
      <a class="sb-sublink" href="/panduan#galeri-elemen">Galeri Elemen &amp; 10 Blok</a>
      <a class="sb-sublink" href="/panduan#galeri-kotak">Galeri Kotak Section</a>
      <a class="sb-sublink" href="/panduan#routing-map">Routing Map &amp; Jalur Domain</a>
      <a class="sb-sublink" href="/panduan#hosting-gratis">Domain &amp; Hosting Gratis (Flowchart)</a>
    </nav>
    <div class="sb-group">
      <div class="sb-label">Lompat ke Panggung</div>
      <div class="sb-niches">${nicheChips}</div>
    </div>
    <div class="sb-foot">
      <button class="sb-ctl" id="themeBtn" type="button">${iconSvg("moon")}<span>Tema: Otomatis</span></button>
      <button class="sb-ctl" id="lt" type="button">${iconSvg("bolt")}<span>Mode hemat</span></button>
    </div>
  </aside>
  <div class="content">
    <main>${page.body}</main>
    <footer class="site-footer ft-rise" data-story-sec aria-label="Footer situs">
      <div class="ft-grid">
        <div class="ft-brand">
          <a class="logo" href="/">swink<b>.</b></a>
          <p>Panggung digital berbasis blok untuk kreator Indonesia. Ringan dibuka dari bio IG &amp; TikTok, bebas pelacak iklan, data JSON portabel.</p>
          <div class="ft-social">
            <a class="act-btn" href="https://instagram.com/swink.my.id" target="_blank" rel="noopener noreferrer">${iconSvg("instagram")}<span>@swink.my.id</span></a>
            <button type="button" class="act-btn" id="replayStoryBtn">${iconSvg("cancel")} Putar ulang scrollytelling</button>
            <button type="button" class="act-btn" id="cookieSettingsBtn">${iconSvg("sliders")} Pengaturan Cookie</button>
          </div>
        </div>
        <nav class="ft-col" aria-label="Navigasi utama footer">
          <b>Navigasi Area Situs</b>
          <a href="/">Beranda</a>
          <a href="/template">Panggung Template</a>
          <a href="/studio">Studio Editor</a>
          <a href="/panduan">Panduan &amp; Galeri</a>
          <a href="/fitur">Fitur &amp; Status</a>
          <a href="/artikel">Cerita &amp; Perbandingan</a>
          <a href="/harga">Paket &amp; Harga</a>
          <a href="/daftar">Masuk / Daftar</a>
        </nav>
        <nav class="ft-col" aria-label="Navigasi 6 panggung niche">
          <b>6 Panggung Niche</b>
          ${NICHES.map(n=>`<a href="/template/${n.slug}">${iconSvg(NICHE_ICONS[n.key] || "layers")}<span>${escapeHtml(n.shortName)}</span></a>`).join("")}
        </nav>
        <div class="ft-col">
          <b>Hukum &amp; Legalisasi</b>
          <a href="/privasi">Kebijakan Privasi</a>
          <a href="/ketentuan">Ketentuan Layanan</a>
          <a href="/lapor">Laporkan Penyalahgunaan</a>
          <p class="ft-legal-note">Mengacu pada prinsip perlindungan data pribadi (UU PDP No. 27/2022) dan moderasi tautan publik (UU ITE) yang berlaku di Indonesia.</p>
        </div>
      </div>
      <div class="ft-bottom">
        <span>© 2026 Swink (swink.my.id). Seluruh hak cipta dilindungi.</span>
        <span>Cookie lokal hanya untuk status scrollytelling kunjungan pertama · Tanpa pelacak iklan</span>
      </div>
    </footer>
  </div>
</div>
<aside class="ck-banner" id="cookieBanner" role="dialog" aria-label="Pemberitahuan cookie dan privasi" hidden>
  <div class="ck-body">
    <b>${iconSvg("lock")} Privasi Jujur &amp; Penggunaan Cookie</b>
    <p>Swink <b>tidak</b> memakai cookie iklan atau pelacak lintas situs. Kami hanya menggunakan cookie esensial (<code>swink_session</code> untuk sesi login Google) dan cookie fungsional ringan (<code>swink_seen_story</code> agar animasi perkenalan hanya tampil di kunjungan pertama). <a href="/privasi">Baca Kebijakan Privasi</a>.</p>
  </div>
  <div class="ck-actions">
    <button type="button" class="act-btn btn-cancel" id="ckRejectBtn">Esensial Saja</button>
    <button type="button" class="btn" id="ckAcceptBtn" style="padding:8px 15px;font-size:13px">Terima &amp; Lanjut</button>
  </div>
</aside>
<script src="/client.js" defer></script>
</body>
</html>`;
}
