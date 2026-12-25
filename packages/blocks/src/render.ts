import type { Block, GigScheduleBlock, Niche, PageDocument } from "./types.js";
import { PLAN_ENTITLEMENTS, type PlanId } from "./plans.js";

export const NICHE_THEMES: Record<Niche, string> = {
  dj: "--tb:#0a0614;--ti:#fff;--ta:#ff2fa3;--tai:#fff;--tr:999px",
  dev: "--tb:#0d1117;--ti:#e6edf3;--ta:#3ddc97;--tai:#0d1117;--tr:6px;--tf:ui-monospace,monospace",
  yt: "--tb:#fff;--ti:#1a1a1a;--ta:#e62117;--tai:#fff;--tr:12px",
  sm: "--tb:linear-gradient(170deg,#ffd1e8,#c9d8ff);--ti:#2a1d4f;--ta:#2a1d4f;--tai:#fff;--tr:999px",
  gm: "--tb:linear-gradient(180deg,#14072e 0%,#3a0f66 45%,#a3195b 100%);--ti:#fff7fb;--ta:#2be6ff;--tai:#08131f;--tr:10px",
  apartment: "--tb:linear-gradient(145deg,#071b2c,#0e5268 48%,#d9a441);--ti:#f7fbff;--ta:#f3b63f;--tai:#102338;--tr:16px"
};

export const NICHE_EMOJI: Record<Niche, string> = {
  dj: "🎧",
  dev: "⌨️",
  yt: "🎥",
  sm: "✨",
  gm: "🎮",
  apartment: "🏙️"
};

export function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function linkRel(rel?: "ugc" | "sponsored"): string {
  return rel === "sponsored" ? "sponsored nofollow noopener" : "ugc nofollow noopener";
}

function formatShortDate(iso: string): { day: string; month: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { day: "--", month: "---" };
  const months = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
  return {
    day: String(d.getUTCDate()).padStart(2, "0"),
    month: months[d.getUTCMonth()] ?? "---"
  };
}

export function renderBlock(block: Block, nowMs: number = Date.now(), slug: string = "", origin: string = ""): string {
  const e = escapeHtml;
  switch (block.type) {
    case "links": {
      const visible = block.items.filter((item) => {
        if (item.showFrom && nowMs < Date.parse(item.showFrom)) return false;
        if (item.showUntil && nowMs > Date.parse(item.showUntil)) return false;
        return true;
      });
      if (visible.length === 0) return "";
      return `<section class="blk">${visible
        .map(
          (item) =>
            `<a class="pb${item.featured ? "" : " o"}" href="${e(item.url)}" rel="${linkRel(item.rel)}">${e(item.label)}</a>`
        )
        .join("")}</section>`;
    }

    case "gig-schedule":
      return `<section class="blk"><h2>Jadwal gig</h2>${block.items
        .map((g) => {
          const { day, month } = formatShortDate(g.startDate);
          const ticket = g.ticketUrl
            ? ` <a class="tag" href="${e(g.ticketUrl)}" rel="ugc nofollow noopener">Tiket</a>`
            : "";
          return `<div class="card"><i>${day}<small>${month}</small></i><div><b>${e(g.title)}</b><small>${e(g.venue)} · ${e(g.city)}</small>${ticket}</div></div>`;
        })
        .join("")}</section>`;

    case "mixtape":
      return `<section class="blk"><h2>Mixtape</h2>${block.items
        .map(
          (m) =>
            `<a class="card" href="${e(m.url)}" rel="ugc nofollow noopener"><i>▶</i><div><b>${e(m.title)}</b><small>${m.minutes ? `${m.minutes} menit · ` : ""}${e(m.platform)}</small></div></a>`
        )
        .join("")}</section>`;

    case "repo":
      return `<section class="blk"><h2>Proyek open source</h2>${block.items
        .map(
          (r) =>
            `<a class="card" href="${e(r.url)}" rel="ugc nofollow noopener"><i>&lt;/&gt;</i><div><b>${e(r.name)}</b>${r.description ? `<small>${e(r.description)}</small>` : ""}</div></a>`
        )
        .join("")}</section>`;

    case "code-snippet":
      return `<section class="blk"><h2>Cuplikan kode (${e(block.language)})</h2><pre class="code"><code>${e(block.code)}</code></pre></section>`;

    case "video":
      return `<section class="blk">${block.title ? `<h2>${e(block.title)}</h2>` : ""}<a class="pb" href="https://youtu.be/${e(block.youtubeId)}" rel="ugc nofollow noopener">▶ Tonton di YouTube</a></section>`;

    case "live-schedule":
      return `<section class="blk"><h2>Jadwal live</h2>${block.items
        .map((item) => {
          const { day, month } = formatShortDate(item.startDate);
          const inner = `<i>${day}<small>${month}</small></i><div><b>${e(item.title)}</b><small>${e(item.platform)}</small></div>`;
          return item.url
            ? `<a class="card" href="${e(item.url)}" rel="ugc nofollow noopener">${inner}</a>`
            : `<div class="card">${inner}</div>`;
        })
        .join("")}</section>`;

    case "donate":
      return `<section class="blk">${
        block.url
          ? `<a class="pb" href="${e(block.url)}" rel="ugc nofollow noopener">${e(block.label)}</a>`
          : `<div class="pb o">${e(block.label)}${block.method === "qris" ? " · QRIS" : ""}</div>`
      }</section>`;

    case "signup":
      return `<section class="blk"><form class="lead" method="post" action="${e(origin)}/api/fans/${e(slug)}"><b>${e(block.label)}</b><input name="contact" required maxlength="120" placeholder="${block.channel === "whatsapp" ? "Nomor WhatsApp kamu" : "Email kamu"}"><button class="pb" type="submit" style="border:0;width:100%;cursor:pointer">Daftar</button></form></section>`;

    case "media-kit":
      return `<section class="blk"><a class="pb" href="${e(block.contactUrl)}" rel="ugc nofollow noopener">${e(block.contactLabel)}</a>${
        block.pdfUrl
          ? `<a class="pb o" href="${e(block.pdfUrl)}" rel="ugc nofollow noopener">Unduh Media Kit (PDF)</a>`
          : ""
      }</section>`;

    case "apartment-catalog": {
      const banners = (block.banners ?? []).slice(0, 8).map((banner) => `<article class="aptbanner"${banner.imageUrl ? ` style="background-image:linear-gradient(90deg,rgba(5,20,34,.9),rgba(5,20,34,.2)),url('${e(banner.imageUrl)}')"` : ""}><b>${e(banner.title)}</b>${banner.desc ? `<small>${e(banner.desc)}</small>` : ""}${banner.ctaUrl ? `<a href="${e(banner.ctaUrl)}" rel="ugc nofollow noopener">${e(banner.ctaLabel || "Lihat promo")}</a>` : ""}</article>`).join("");
      const units = block.units.map((unit) => `<article class="aptunit"><div class="aptunithead"><div><b>${e(unit.name)}</b>${unit.location ? `<small>📍 ${e(unit.location)}</small>` : ""}${unit.capacity ? `<small>👥 ${e(unit.capacity)}</small>` : ""}</div><span class="apttype">${unit.stayType === "transit" ? "TRANSIT" : "STAY"}</span></div>${unit.amenities?.length ? `<small class="aptamenities">${unit.amenities.slice(0, 6).map(e).join(" · ")}</small>` : ""}<div class="aptprices">${unit.durations.map((d) => `<div><small>${e(d.duration)}</small><strong>Rp${d.price.toLocaleString("id-ID")}</strong>${d.originalPrice ? `<del>Rp${d.originalPrice.toLocaleString("id-ID")}</del>` : ""}${d.promo ? `<em>${e(d.promo)}</em>` : ""}</div>`).join("")}</div>${unit.bookingUrl ? `<a class="pb" href="${e(unit.bookingUrl)}" rel="ugc nofollow noopener">Pilih unit</a>` : ""}</article>`).join("");
      return `<section class="blk apt"><h2>${e(block.title || "Pilih unit apartment")}</h2>${block.subtitle ? `<p class="lpp">${e(block.subtitle)}</p>` : ""}${banners ? `<div class="aptbanners">${banners}</div>` : ""}<div class="aptunits">${units}</div></section>`;
    }

    case "landing": {
      const items = block.items || [];
      const c1 = items[0] || { title: block.title || "Penawaran Utama", desc: "" };
      const c2 = items[1] || { title: "Mulai Sekarang", desc: "" };
      const c3 = items[2] || { title: "Pelajari", desc: "" };
      if (block.variant === "lp-hero") {
        const extra = items.slice(3).filter((it) => it && it.title);
        const grid = extra.length
          ? `<div class="lpgrid">${extra
              .map((it) => `<div class="card lpcard"><b>${e(it.title)}</b>${it.desc ? `<small>${e(it.desc)}</small>` : ""}</div>`)
              .join("")}</div>`
          : "";
        return `<section class="blk lp"><h2>${e(block.title || c1.title)}</h2>${c1.desc ? `<p class="lpp">${e(c1.desc)}</p>` : ""}<div class="lprow"><a class="pb" href="#kontak">${e(c2.title)}</a><a class="pb o" href="#faq">${e(c3.title)}</a></div>${grid}</section>`;
      }
      if (block.variant === "lp-faq") {
        return `<section class="blk" id="faq"><h2>${e(block.title || "FAQ")}</h2>${items
          .map((it, i) => `<details class="card faq"${i === 0 ? " open" : ""}><summary>${e(it.title)}</summary>${it.desc ? `<small>${e(it.desc)}</small>` : ""}</details>`)
          .join("")}</section>`;
      }
      if (block.variant === "lp-pricing") {
        return `<section class="blk"><h2>${e(block.title || "Paket & Harga")}</h2>${items
          .map((it, i) => `<div class="card${i === 1 ? " pop" : ""}"><div><b>${e(it.title)}</b>${it.desc ? `<small>${e(it.desc)}</small>` : ""}</div></div>`)
          .join("")}</section>`;
      }
      if (block.variant === "lp-testi") {
        return `<section class="blk"><h2>${e(block.title || "Testimoni")}</h2>${items
          .map((it) => `<div class="card"><div><small style="color:#ffd23f">★★★★★</small><small>“${e(it.desc || "")}”</small><b>— ${e(it.title)}</b></div></div>`)
          .join("")}</section>`;
      }
      return `<section class="blk" id="kontak"><form class="lead" method="post" action="${e(origin)}/api/fans/${e(slug)}"><b>${e(block.title || c1.title)}</b>${c1.desc ? `<small>${e(c1.desc)}</small>` : ""}<input name="contact" required maxlength="120" placeholder="Email atau WhatsApp aktif"><button class="pb" type="submit" style="border:0;width:100%;cursor:pointer">${e(c2.title || "Kirim")}</button></form></section>`;
    }
  }
}

const PUBLIC_PAGE_CSS = `
:root{box-sizing:border-box}*,*::before,*::after{box-sizing:inherit}
body{margin:0;min-height:100svh;background:var(--tb);color:var(--ti);font-family:var(--tf,system-ui,-apple-system,sans-serif);line-height:1.5;display:flex;justify-content:center}
main{width:100%;max-width:460px;padding:36px 18px 48px;text-align:center}
.av{width:84px;height:84px;border-radius:50%;margin:0 auto 12px;display:grid;place-items:center;font-size:36px;background:var(--ta);color:var(--tai);overflow:hidden}
.av img{width:100%;height:100%;object-fit:cover}
.cov{height:128px;margin:-36px -18px -42px;background-size:cover;background-position:center;border-radius:0 0 22px 22px}
.srow{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0 0 18px}
.srow a{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;text-decoration:none;color:inherit;border:1px solid color-mix(in srgb,var(--ti) 26%,transparent)}
.lpp{margin:0 0 12px;font-size:14px;opacity:.85}
.lprow{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.lpgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;text-align:left}
.lpcard{display:flex;flex-direction:column;gap:2px;padding:10px 12px}
.lpcard small{opacity:.75;font-size:12px}
.faq{display:block}.faq summary{cursor:pointer;font-weight:700}.faq small{margin-top:6px}
.pop{border-color:var(--ta)}
.lead{display:grid;gap:8px;padding:14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--ti) 24%,transparent);background:color-mix(in srgb,var(--ti) 7%,transparent)}
.lead input{padding:10px 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--ti) 28%,transparent);background:transparent;color:inherit;font:inherit}
h1{margin:0 0 6px;font-size:26px;letter-spacing:-.4px}
.bio{margin:0 0 22px;font-size:15px;opacity:.85}
.blk{margin:0 0 18px;text-align:left}
.blk h2{font-size:15px;opacity:.75;margin:0 0 10px;text-transform:uppercase;letter-spacing:.6px}
.pb{display:block;text-align:center;text-decoration:none;margin:0 0 10px;padding:13px 16px;font-weight:600;background:var(--ta);color:var(--tai);border-radius:var(--tr,14px)}
.pb.o{background:transparent;color:var(--ti);border:1.5px solid var(--ta)}
.card{display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit;padding:12px;border-radius:12px;border:1px solid color-mix(in srgb,var(--ti) 22%,transparent);background:color-mix(in srgb,var(--ti) 7%,transparent);margin-bottom:9px}
.card i{font-style:normal;font-weight:800;font-size:18px;color:var(--ta);min-width:42px;text-align:center;line-height:1.1}
.card small{display:block;opacity:.75;font-size:13px}
.tag{display:inline-block;margin-top:4px;font-size:12px;color:var(--ta);font-weight:600}
.code{margin:0;padding:12px;border-radius:10px;background:rgba(13,17,23,.82);color:#e6edf3;font:12px/1.5 ui-monospace,monospace;overflow-x:auto}
footer{margin-top:28px;font-size:12px;opacity:.65;text-align:center}
footer a{color:inherit}
.wm{position:fixed;right:14px;bottom:14px;z-index:20;display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;font:700 12px/1.2 system-ui,sans-serif;color:#fff;background:rgba(12,9,32,.86);border:1px solid rgba(255,255,255,.28);box-shadow:0 8px 20px -6px rgba(0,0,0,.6);text-decoration:none}
.wm b{color:#ff5fa2}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`.trim();

export interface RenderOptions {
  plan?: PlanId;
  now?: number;
}

/**
 * Pure SSR renderer shared between Cloudflare Edge Worker and editor/web previews.
 */
export function renderPublicPage(
  doc: PageDocument,
  slug: string,
  origin: string,
  options: RenderOptions = {}
): string {
  const e = escapeHtml;
  const plan: PlanId = options.plan ?? "free";
  const nowMs = options.now ?? Date.now();
  const showWatermark = PLAN_ENTITLEMENTS[plan].watermarkRequired;
  const name = e(doc.profile.name);
  const bio = e(doc.profile.bio ?? "");
  const metaDesc = e(doc.seo?.metaDescription ?? doc.profile.bio ?? `${doc.profile.name} di Swink`);
  const canonical = `${origin}/${e(slug)}`;
  const accentOverride = doc.theme.accent ? `;--ta:${e(doc.theme.accent)}` : "";
  const themeStyle = `${NICHE_THEMES[doc.niche]}${accentOverride}`;

  const gigBlocks = doc.blocks.filter((b): b is GigScheduleBlock => b.type === "gig-schedule");
  const eventsLd = gigBlocks.flatMap((b) =>
    b.items.map((g) => ({
      "@type": "Event",
      name: g.title,
      startDate: g.startDate,
      location: { "@type": "Place", name: g.venue, address: g.city },
      ...(g.ticketUrl ? { url: g.ticketUrl } : {})
    }))
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        url: canonical,
        mainEntity: { "@type": "Person", name: doc.profile.name, description: doc.profile.bio ?? "" }
      },
      ...eventsLd
    ]
  };

  const blocksHtml = doc.blocks.map((b) => renderBlock(b, nowMs, slug, origin)).join("");
  const coverHtml = doc.profile.coverAssetId
    ? `<div class="cov" style="background-image:url('${e(origin)}/media/${e(doc.profile.coverAssetId)}')"></div>`
    : "";
  const avHtml = doc.profile.avatarAssetId
    ? `<div class="av"><img src="${e(origin)}/media/${e(doc.profile.avatarAssetId)}" alt="${name}"></div>`
    : `<div class="av" aria-hidden="true">${NICHE_EMOJI[doc.niche]}</div>`;
  const socials = Object.entries(doc.profile.socials ?? {}).filter(([, u]) => typeof u === "string" && u.startsWith("https://"));
  const socialHtml = socials.length
    ? `<div class="srow">${socials.map(([k, u]) => `<a href="${e(u)}" rel="ugc nofollow noopener">${e(k.toUpperCase())}</a>`).join("")}</div>`
    : "";

  return `<!doctype html>
<html lang="id" style="${themeStyle}"${doc.theme.lite ? ' class="lite"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${name} | Swink</title>
<meta name="description" content="${metaDesc}">
<link rel="canonical" href="${canonical}">
${doc.seo?.indexable ? "" : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="profile">
<meta property="og:title" content="${name} | Swink">
<meta property="og:description" content="${metaDesc}">
<meta property="og:url" content="${canonical}">
<style>${PUBLIC_PAGE_CSS}</style>
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body>
<main>
  ${coverHtml}
  ${avHtml}
  <h1>${name}</h1>
  ${bio ? `<p class="bio">${bio}</p>` : ""}
  ${socialHtml}
  ${blocksHtml}
  <footer><a href="${e(origin)}">swink.my.id/${e(slug)}</a> · <a href="${e(origin)}/lapor?slug=${e(slug)}">Laporkan halaman</a></footer>
</main>
${showWatermark ? `<a class="wm" href="${e(origin)}">✦ <b>swink.my.id</b></a>` : ""}
</body>
</html>`;
}
