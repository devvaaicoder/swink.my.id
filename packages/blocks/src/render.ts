import type { Block, BlockStyle, GigScheduleBlock, MediaKind, Niche, PageDocument } from "./types.js";
import { PLAN_ENTITLEMENTS, type PlanId } from "./plans.js";
import { isSafeAssetId, isTypedAssetId, isWechatId, normalizeSocialUrl, parseHttpsUrl, parseVideoEmbed, socialProvider, videoEmbedSrc, soundCloudPlayer } from "./urls.js";

import { getTemplate, SURFACES, DJ_SHOWCASE_VARIANTS } from "./templates.js";

export const NICHE_THEMES: Record<Niche, string> = {
  dj: "--tb:#0a0614;--ti:#fff;--ta:#ff2fa3;--tai:#fff;--tr:999px",
  dev: "--tb:#0d1117;--ti:#e6edf3;--ta:#3ddc97;--tai:#0d1117;--tr:6px;--tf:ui-monospace,monospace",
  yt: "--tb:#fff;--ti:#1a1a1a;--ta:#e62117;--tai:#fff;--tr:12px",
  sm: "--tb:linear-gradient(170deg,#ffd1e8,#c9d8ff);--ti:#2a1d4f;--ta:#2a1d4f;--tai:#fff;--tr:999px",
  gm: "--tb:linear-gradient(180deg,#14072e 0%,#3a0f66 45%,#a3195b 100%);--ti:#fff7fb;--ta:#2be6ff;--tai:#08131f;--tr:10px",
  apartment: "--tb:linear-gradient(145deg,#071b2c,#0e5268 48%,#d9a441);--ti:#f7fbff;--ta:#f3b63f;--tai:#102338;--tr:16px"
};

// Existing Studio canvas presets, represented as fixed CSS values rather than user-supplied CSS.
const CANVAS_BACKGROUNDS = {
  aurora: "radial-gradient(85% 45% at 15% 8%,rgba(255,62,138,.52),transparent 65%),radial-gradient(75% 50% at 88% 38%,rgba(34,211,238,.42),transparent 65%),radial-gradient(65% 55% at 28% 92%,rgba(139,92,246,.52),transparent 65%),#0a0618",
  prism: "radial-gradient(95% 48% at 50% 0%,rgba(43,230,255,.34),transparent 62%),conic-gradient(from 210deg at 78% 28%,rgba(124,58,237,.36),rgba(255,47,163,.24),transparent 45%),radial-gradient(80% 55% at 12% 86%,rgba(255,61,139,.36),transparent 65%),linear-gradient(175deg,#09061a,#150a30 52%,#0c071f)",
  borealis: "radial-gradient(85% 40% at 18% 4%,rgba(61,220,151,.24),transparent 62%),radial-gradient(70% 45% at 92% 48%,rgba(14,165,233,.16),transparent 65%),radial-gradient(65% 45% at 25% 96%,rgba(16,185,129,.14),transparent 65%),linear-gradient(180deg,#070b10,#0b1118 55%,#070a0f)",
  sunset: "radial-gradient(90% 42% at 20% 6%,rgba(255,92,56,.38),transparent 64%),radial-gradient(75% 46% at 85% 44%,rgba(255,176,46,.24),transparent 64%),linear-gradient(175deg,#1b0d10,#160e16 55%,#0e0a0e)",
  silk: "radial-gradient(85% 44% at 82% 8%,rgba(255,122,165,.38),transparent 62%),radial-gradient(75% 50% at 14% 58%,rgba(168,85,247,.32),transparent 65%),linear-gradient(170deg,#211033,#160d28 56%,#0f0a1d)"
};
const FONTS = {
  system: "system-ui,-apple-system,sans-serif", mono: "ui-monospace,monospace",
  serif: "Georgia,serif", rounded: "ui-rounded,system-ui,sans-serif"
};

export const NICHE_EMOJI: Record<Niche, string> = {
  dj: "🎧",
  dev: "⌨️",
  yt: "🎥",
  sm: "✨",
  gm: "🎮",
  apartment: "🏙️"
};

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X",
  spotify: "Spotify", github: "GitHub", line: "LINE", wechat: "WeChat",
  whatsapp: "WhatsApp", threads: "Threads"
};
const NICHE_PATHS: Record<Niche, string> = {
  dj: '<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2z"/>',
  dev: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  yt: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  sm: '<path d="M12 2v5m0 10v5M2 12h5m10 0h5m-3.6-6.4-3.5 3.5m-5.8 5.8-3.5 3.5M5.6 5.6l3.5 3.5m5.8 5.8 3.5 3.5"/>',
  gm: '<path d="M6 8h12c2 0 4 8 4 10s-2 3-4 1l-3-3H9l-3 3c-2 2-4 1-4-1s2-10 4-10zM7 11v4m-2-2h4m7 0h.01M19 11h.01"/>',
  apartment: '<path d="M3 21h18M6 21V5l12-3v19M10 7h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1m-4 6v-3h3v3"/>'
};
const FUNCTIONAL_ICON_PATHS = {
  play: '<path d="m8 5 11 7-11 7z"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  location: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M2 20v-3a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v3M17 5a3 3 0 0 1 0 6m2 2a5 5 0 0 1 3 5v2"/>'
} as const;
function functionalIcon(name: keyof typeof FUNCTIONAL_ICON_PATHS): string {
  return `<svg class="functional-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FUNCTIONAL_ICON_PATHS[name]}</svg>`;
}

function nicheIcon(niche: Niche): string {
  return `<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${NICHE_PATHS[niche]}</svg>`;
}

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

/** Only bounded theme tokens enter style attributes, never creator-written CSS. */
function styleAttr(style?: BlockStyle): string {
  if (!style) return "";
  const css: string[] = [];
  if (style.glass === false && !style.finish) css.push("background:transparent", "box-shadow:none");
  if (style.border) {
    const { color, width, radius } = style.border;
    if (typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color)) css.push(`border-color:${color}`);
    if (typeof width === "number" && Number.isInteger(width) && width >= 0 && width <= 4) css.push("border-style:solid", `border-width:${width}px`);
    if (typeof radius === "number" && Number.isInteger(radius) && radius >= 0 && radius <= 32) css.push(`border-radius:${radius}px`);
  }
  return (css.length ? ` style="${css.join(";")}"` : "") + (style.finish && ["none","solid","soft","neon","minimal"].includes(style.finish) ? ` data-finish="${style.finish}"` : "");
}

function mediaSrc(origin: string, assetId?: string, external?: string): string | null {
  if (isSafeAssetId(assetId)) return `${origin}/media/${assetId.split("/").map(encodeURIComponent).join("/")}`;
  return parseHttpsUrl(external)?.href ?? null;
}

function photoMarkup(src: string, alt: string, className = "photo"): string {
  return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="640" height="480" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
}

function localMedia(kind: Exclude<MediaKind,"image">, id: string | undefined, title: string, origin:string, auto=false, posterId?:string):string {
  if (!isTypedAssetId(id,kind)) return "";
  const src = mediaSrc(origin,id)!;
  const e=escapeHtml;
  const fallback = `<a class="media-fallback" href="${e(src)}" rel="nofollow noopener"${kind==="pdf"?" download":""}>${kind==="pdf"?"Unduh PDF":kind==="audio"?"Buka audio":"Buka video"} · ${e(title)}</a>`;
  if (kind==="pdf") return fallback;
  if (kind==="audio") return `<audio controls preload="none" src="${e(src)}" aria-label="${e(title)}"></audio>${fallback}`;
  const poster = isTypedAssetId(posterId,"image") ? mediaSrc(origin,posterId):null;
  return `<video class="local-video" controls playsinline preload="none" src="${e(src)}" aria-label="${e(title)}"${poster?` poster="${e(poster)}"`:""}${auto?' muted data-sw-autoplay="native"':""}></video>${fallback}`;
}
function blockHasLocalVideo(block:Block):boolean {
  return block.type==="media" && block.items.some(i=>i.kind==="video"&&isTypedAssetId(i.assetId,"video")) ||
    block.type==="dj-showcase" && block.items.some(i=>isTypedAssetId(i.videoAssetId,"video")) ||
    block.type==="apartment-catalog" && block.units.some(i=>isTypedAssetId(i.videoAssetId,"video"));
}
function soundCloudMarkup(value: unknown,title: string): string {
  const player=soundCloudPlayer(value);
  if(!player)return "";
  return `<div class="soundcloud-audio"><iframe class="soundcloud-player" src="${escapeHtml(player.src)}" title="${escapeHtml(title)} · SoundCloud" width="100%" height="${player.height}" loading="lazy" scrolling="no" referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="soundcloud-link" href="${escapeHtml(player.href)}" rel="ugc nofollow noopener">Buka di SoundCloud ↗</a></div>`;
}

export function renderBlock(block: Block, nowMs: number = Date.now(), slug: string = "", origin: string = "", autoplay = true): string {
  const html = renderBlockCore(block, nowMs, slug, origin, autoplay);
  return html.replace(/^<section class="([^"]+)"/, (_match, classes: string) => `<section class="${classes}"${styleAttr(block.style)}`);
}

function renderBlockCore(block: Block, nowMs: number, slug: string, origin: string, autoplay: boolean): string {
  const e = escapeHtml;
  switch (block.type) {
    case "links": {
      const visible = block.items.filter((item) => {
        if (item.showFrom && nowMs < Date.parse(item.showFrom)) return false;
        if (item.showUntil && nowMs > Date.parse(item.showUntil)) return false;
        return true;
      });
      if (visible.length === 0) return "";
      return `<section class="blk${block.layout === "grid" ? " link-grid" : ""}">${visible
        .map(
          (item) =>
            `<a class="pb${item.featured ? "" : " o"}"${styleAttr(item.style)} href="${e(item.url)}" rel="${linkRel(item.rel)}">${e(item.label)}</a>`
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
            m.platform==="soundcloud"&&soundCloudPlayer(m.url)
              ? `<article class="media-item"><b>${e(m.title)}</b>${soundCloudMarkup(m.url,m.title)}</article>`
              : `<a class="card" href="${e(m.url)}" rel="ugc nofollow noopener"><i>${functionalIcon("play")}</i><div><b>${e(m.title)}</b><small>${m.minutes ? `${m.minutes} menit · ` : ""}${e(m.platform)}</small></div></a>`
        )
        .join("")}</section>`;

    case "repo":
      return `<section class="blk"><h2>Proyek open source</h2>${block.items
        .map(
          (r) =>
            `<a class="card" href="${e(r.url)}" rel="ugc nofollow noopener"><i>${functionalIcon("code")}</i><div><b>${e(r.name)}</b>${r.description ? `<small>${e(r.description)}</small>` : ""}</div></a>`
        )
        .join("")}</section>`;

    case "code-snippet":
      return `<section class="blk"><h2>Cuplikan kode (${e(block.language)})</h2><pre class="code"><code>${e(block.code)}</code></pre></section>`;

    case "video": {
      // Existing video-ID documents retain their click-through behavior; a new provider URL opts into an embed.
      const video = parseVideoEmbed(block.url);
      const heading = block.title ? `<h2>${e(block.title)}</h2>` : "";
      if (!video) {
        const id = typeof block.youtubeId === "string" && /^[A-Za-z0-9_-]{11}$/.test(block.youtubeId) ? block.youtubeId : null;
        return id ? `<section class="blk">${heading}<a class="pb" href="https://youtu.be/${e(id)}" rel="ugc nofollow noopener">${functionalIcon("play")} Tonton di YouTube</a></section>` : "";
      }
      const auto = autoplay && block.autoplay !== false;
      const name = video.provider === "youtube" ? "YouTube" : "TikTok";
      const aspect = block.aspect === "portrait" ? "tt-player" : block.aspect === "landscape" ? "yt-player" : (video.provider === "youtube" && !new URL(block.url!).pathname.startsWith("/shorts/") ? "yt-player" : "tt-player");
      const src = videoEmbedSrc(video, auto);
      const frameAttrs = auto ? `data-sw-autoplay="${e(src)}" data-sw-manual="${e(videoEmbedSrc(video, false))}"` : `src="${e(src)}"`;
      return `<section class="blk">${heading}<iframe class="video-frame ${aspect}" ${frameAttrs} title="${e(block.title || name + " video player")}" loading="${auto ? "eager" : "lazy"}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="pb o" href="${e(video.href)}" rel="ugc nofollow noopener">Buka di ${name}</a></section>`;
    }

    case "media": {
      let auto=autoplay;
      const items=block.items.map(i=>{
        const play=auto&&i.kind==="video"&&isTypedAssetId(i.assetId,"video"); if(play) auto=false;
        return `<article class="media-item"><b>${e(i.title)}</b>${localMedia(i.kind,i.assetId,i.title,origin,play,i.posterAssetId)}</article>`;
      }).join("");
      return `<section class="blk media-block"><h2>${e(block.title||"Media")}</h2>${items}</section>`;
    }
    case "dj-showcase": {
      const variant=DJ_SHOWCASE_VARIANTS.includes(block.variant)?block.variant:"vinyl";
      const logo=isTypedAssetId(block.logoAssetId,"image",true)?mediaSrc(origin,block.logoAssetId):null;
      const visual=`<div class="dj-visual dj-${variant}" aria-hidden="true"><div class="dj-disc">${logo?`<img src="${e(logo)}" alt="" width="96" height="96" loading="lazy" decoding="async">`:"<span>SW</span>"}</div><div class="dj-detail"></div></div>`;
      let auto=autoplay;
      const items=block.items.map(i=>{
        const play=auto&&isTypedAssetId(i.videoAssetId,"video"); if(play) auto=false;
        const art=isTypedAssetId(i.artworkAssetId,"image")?mediaSrc(origin,i.artworkAssetId):null;
        return `<article class="media-item">${art?photoMarkup(art,i.title):""}<b>${e(i.title)}</b>${i.description?`<p>${e(i.description)}</p>`:""}${localMedia("audio",i.audioAssetId,i.title,origin)}${localMedia("video",i.videoAssetId,i.title,origin,play)}${localMedia("pdf",i.pdfAssetId,i.title,origin)}${soundCloudMarkup(i.url,i.title)||(parseHttpsUrl(i.url)?`<a class="pb o" href="${e(i.url!)}" rel="ugc nofollow noopener">Lihat detail</a>`:"")}</article>`;
      }).join("");
      return `<section class="blk dj-showcase"><h2>${e(block.title||"DJ showcase")}</h2>${visual}${items}</section>`;
    }
    case "photos": {
      const items = block.items.map((item) => {
        const src = mediaSrc(origin, item.assetId, item.url);
        return src ? photoMarkup(src, item.alt || "") : "";
      }).filter(Boolean);
      return items.length ? `<section class="blk">${block.title ? `<h2>${e(block.title)}</h2>` : ""}<div class="photo-grid">${items.join("")}</div></section>` : "";
    }

    case "section": {
      const items = block.items.map((item) => {
        const src = mediaSrc(origin, item.assetId, item.imageUrl);
        const cover=src&&item.imageMode==="cover";
        const image = src ? photoMarkup(src, item.title, cover?"section-image section-cover":"section-image") : "";
        const inner = `${image}<div><b>${e(item.title)}</b>${item.desc ? `<small>${e(item.desc)}</small>` : ""}</div>`;
        const visual=[item.color&&/^#[0-9a-fA-F]{6}$/.test(item.color)?`--item-color:${item.color}`:"",item.col?`--item-col:${item.col}`:"",item.row?`--item-row:${item.row}`:""].filter(Boolean).join(";");
        const iv=visual?` style="${visual}"`:"";
        return parseHttpsUrl(item.url) ? `<a class="card section-item${cover?" section-photo-cover":""}"${iv} href="${e(item.url!)}" rel="ugc nofollow noopener">${inner}</a>` : `<div class="card section-item${cover?" section-photo-cover":""}"${iv}>${inner}</div>`;
      });
      const tileHtml=block.design==="horizontal"&&items.length>1?items[0]+`<div class="section-track">${items.slice(1).join("")}</div>`:items.join("");
      const countdown = block.design==="countdown" && block.countdownAt && Number.isFinite(Date.parse(block.countdownAt)) ? countdownMarkup(block.countdownAt,block.title||"Acara",nowMs) : "";
      return `<section class="blk">${block.title ? `<h2>${e(block.title)}</h2>` : ""}${countdown}<div class="section-items${block.layout === "grid" ? " section-grid" : ""}${block.design?" design-"+block.design:""}">${tileHtml}</div></section>`;
    }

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
      const banners = (block.banners ?? []).slice(0, 8).map((banner) => `<article class="aptbanner">${parseHttpsUrl(banner.imageUrl) ? photoMarkup(banner.imageUrl!, banner.title, "aptbanner-image") : ""}<b>${e(banner.title)}</b>${banner.desc ? `<small>${e(banner.desc)}</small>` : ""}${banner.ctaUrl ? `<a href="${e(banner.ctaUrl)}" rel="ugc nofollow noopener">${e(banner.ctaLabel || "Lihat promo")}</a>` : ""}</article>`).join("");
      let unitAuto=autoplay;
      const units = block.units.map((unit) => {
        const play=unitAuto&&isTypedAssetId(unit.videoAssetId,"video");if(play)unitAuto=false;
        const pictures=(unit.photoAssetIds??[]).filter(id=>isTypedAssetId(id,"image")).map(id=>photoMarkup(mediaSrc(origin,id)!,unit.name)).join("");
        return `<article class="aptunit">${pictures?`<div class="photo-grid">${pictures}</div>`:""}${localMedia("video",unit.videoAssetId,unit.name,origin,play)}${localMedia("pdf",unit.pdfAssetId,unit.name,origin)}<div class="aptunithead"><div><b>${e(unit.name)}</b>${unit.location ? `<small>${functionalIcon("location")} ${e(unit.location)}</small>` : ""}${unit.capacity ? `<small>${functionalIcon("people")} ${e(unit.capacity)}</small>` : ""}</div><span class="apttype">${unit.stayType === "transit" ? "TRANSIT" : "STAY"}</span></div>${unit.amenities?.length ? `<small class="aptamenities">${unit.amenities.slice(0, 6).map(e).join(" · ")}</small>` : ""}<div class="aptprices">${unit.durations.map((d) => `<div><small>${e(d.duration)}</small><strong>Rp${d.price.toLocaleString("id-ID")}</strong>${d.originalPrice ? `<del>Rp${d.originalPrice.toLocaleString("id-ID")}</del>` : ""}${d.promo ? `<em>${e(d.promo)}</em>` : ""}</div>`).join("")}</div>${unit.bookingUrl ? `<a class="pb" href="${e(unit.bookingUrl)}" rel="ugc nofollow noopener">Pilih unit</a>` : ""}</article>`;}).join("");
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

export const DJ_VISUAL_CSS = `
/* Shared DJ graphic for marketing, Studio and the published page.
   All objects are decorative CSS shapes, not external media or fake playback. */
.dj-visual{position:relative;display:block;isolation:isolate;flex:none;width:min(100%,540px);aspect-ratio:16/10;height:auto;min-height:0;margin:12px auto 18px;overflow:hidden;border:0;background:radial-gradient(ellipse at 40% 60%,color-mix(in srgb,var(--ta) 24%,transparent),transparent 68%);border-radius:0;--disc-size:52%;--disc-left:43%;--disc-top:47%}
.dj-visual::before,.dj-visual::after,.dj-detail,.dj-detail::before,.dj-detail::after{position:absolute;content:"";pointer-events:none}
.dj-visual::before{inset:12% 13% 13% 4%;border-radius:9%;background:linear-gradient(135deg,#33343f,#15141e 65%,#292938);border:1px solid #ffffff37;box-shadow:0 9px 18px #0005,inset 0 2px 0 #ffffff20;transform:rotate(-3deg);z-index:0}
.dj-visual::after{left:7%;right:9%;bottom:4%;height:9%;background:repeating-linear-gradient(90deg,#ffce89 0 2%,color-mix(in srgb,var(--ta) 85%,#fff) 2% 3%,transparent 3% 6%);clip-path:polygon(0 65%,12% 23%,23% 57%,34% 7%,44% 66%,55% 36%,67% 2%,78% 58%,90% 15%,100% 61%,100% 100%,0 100%);opacity:.7;z-index:0}
.dj-disc{position:absolute;display:grid;place-items:center;top:var(--disc-top);left:var(--disc-left);width:var(--disc-size);height:auto;aspect-ratio:1;border-radius:50%;border:1px solid #ffffff22;background:repeating-radial-gradient(circle,#1b1a24 0 3px,#292832 4px 5px,#121119 6px 8px);box-shadow:0 10px 18px #0008,inset 0 0 0 4px #08080c;transform:translate(-50%,-50%);animation:sw-dj-spin 16s linear infinite;z-index:2}
.dj-disc::before{content:"";position:absolute;inset:0;border-radius:inherit;background:conic-gradient(from 35deg,transparent,#c7c2ef28 30deg,transparent 74deg,transparent 218deg,#ffedf830 239deg,transparent 281deg);pointer-events:none}
.dj-disc>img,.dj-disc>span{position:relative;display:grid;place-items:center;width:42%;height:42%;aspect-ratio:1;object-fit:contain;border-radius:50%;background:#f7e4cb;color:#222232;font:800 clamp(10px,4cqi,24px)/1 system-ui,sans-serif;letter-spacing:.04em}
.dj-disc>img{background:transparent;border-radius:0}
.dj-detail{z-index:3}
.dj-vinyl .dj-detail{right:17%;top:21%;width:3%;height:47%;background:linear-gradient(90deg,#55545f,#ddd6dc,#9c99a5);border-radius:999px;transform:rotate(24deg);transform-origin:top center;box-shadow:2px 3px 6px #0006}
.dj-vinyl .dj-detail::before{width:260%;aspect-ratio:1;left:50%;top:-5%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle,#eee 0 19%,#77717f 21% 42%,#1f1e29 43% 100%);border:1px solid #95909d}
.dj-vinyl .dj-detail::after{width:190%;height:19%;bottom:-3%;left:50%;transform:translateX(-50%) rotate(-9deg);border-radius:2px;background:linear-gradient(#302b37,#0d0d12);border-bottom:2px solid var(--ta)}
/* Tape: real horizontal shell, two reels and a tape window. */
.dj-cassette{--disc-size:22%;--disc-left:32%;--disc-top:43%}
.dj-cassette::before{inset:17% 7% 20%;border-radius:8%;background:linear-gradient(180deg,#b7a7bd 0 15%,#46414f 16% 69%,#17151f 70% 100%);border:2px solid #cbbed1;box-shadow:0 10px 18px #0006;transform:rotate(-3deg)}
.dj-cassette .dj-disc,.dj-cassette .dj-detail::after{background:repeating-conic-gradient(#171923 0deg 29deg,#a19cae 31deg 43deg);box-shadow:inset 0 0 0 3px #171923,0 2px 5px #0007}
.dj-cassette .dj-disc>img,.dj-cassette .dj-disc>span{width:59%;height:59%;font-size:clamp(9px,3cqi,16px)}
.dj-cassette .dj-detail{inset:29% 13% 37%;border:1px solid #b9adbd78;background:#08090e;border-radius:6%;z-index:1}
.dj-cassette .dj-detail::before{left:21%;right:21%;bottom:-47%;height:27%;border-radius:5px 5px 0 0;background:linear-gradient(90deg,#3e3748,#a69aaf,#382f42);border:1px solid #ffffff35}
.dj-cassette .dj-detail::after{width:29%;aspect-ratio:1;right:12%;top:50%;transform:translateY(-50%);border-radius:50%;animation:sw-dj-tape 16s linear infinite}
.dj-deck{--disc-size:43%;--disc-left:31%;--disc-top:47%}
.dj-deck::before{inset:12% 4% 12%;transform:rotate(-2deg)}
.dj-deck .dj-detail{right:9%;top:24%;width:35%;height:48%;border-radius:6%;background:repeating-linear-gradient(90deg,transparent 0 17%,#8d8496 18% 20%,transparent 21% 33%);border:1px solid #a9a1bd70}
.dj-deck .dj-detail::before{left:7%;right:7%;top:12%;height:20%;background:repeating-linear-gradient(90deg,#bbb3c5 0 14%,transparent 15% 32%);border-radius:3px}
.dj-deck .dj-detail::after{left:9%;right:9%;bottom:9%;height:18%;background:repeating-linear-gradient(90deg,var(--ta) 0 15%,transparent 16% 34%)}
.dj-waveform{--disc-size:34%;--disc-left:27%;--disc-top:43%}
.dj-waveform::before{inset:16% 4% 17%;transform:none;background:linear-gradient(135deg,#252036,#141522)}
.dj-waveform .dj-detail{right:8%;width:50%;top:24%;height:42%;background:repeating-linear-gradient(90deg,transparent 0 4%,var(--ta) 5% 8%,transparent 9% 12%);clip-path:polygon(0 44%,10% 29%,20% 69%,30% 6%,40% 60%,50% 14%,60% 80%,70% 30%,80% 68%,90% 9%,100% 43%,100% 63%,90% 91%,80% 47%,70% 74%,60% 30%,50% 85%,40% 39%,30% 92%,20% 44%,10% 77%,0 60%)}
.dj-sleeve{--disc-size:46%;--disc-left:64%;--disc-top:46%}
.dj-sleeve::before{inset:10% 51% 13% 6%;transform:rotate(-7deg);border-radius:4%;background:linear-gradient(150deg,color-mix(in srgb,var(--ta) 60%,#2b203f),#171421 70%);z-index:3}
.dj-sleeve .dj-detail{left:12%;top:22%;width:29%;aspect-ratio:1;z-index:4;border-radius:50%;border:2px solid #f3d8cb89;background:repeating-conic-gradient(from 15deg,#f2c7ab77 0 15deg,transparent 16deg 48deg)}
.dj-sleeve .dj-detail::after{left:0;right:0;bottom:-30%;height:12%;border-block:1px solid #f2c7ab77}
@keyframes sw-dj-spin{to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes sw-dj-tape{to{transform:translateY(-50%) rotate(360deg)}}
.lite .dj-disc,.lite .dj-detail::after,.dj-visual:hover .dj-disc,.dj-visual:hover .dj-detail::after{animation-play-state:paused}
@media(prefers-reduced-motion:reduce){.dj-disc,.dj-detail::after{animation:none!important}}
.soundcloud-audio{width:100%;min-width:0;max-width:100%;display:grid;gap:8px;margin:8px 0}
.soundcloud-player{width:100%;max-width:100%;border:0;background:#fff;border-radius:12px;display:block}
.soundcloud-link{font-size:12px;color:var(--ta);overflow-wrap:anywhere;text-decoration:underline}
.soundcloud-placeholder{width:100%;min-width:0;padding:12px;display:grid;gap:8px;background:#17151e;color:#fff;border-radius:12px;border:1px solid #ff77004d}
.soundcloud-placeholder b{color:#ff983e}.soundcloud-placeholder small{line-height:1.45;color:#e8e1ef}

`.trim();

const PUBLIC_PAGE_CSS = `
:root{box-sizing:border-box}*,*::before,*::after{box-sizing:inherit}
body{margin:0;min-height:100svh;background:var(--tb);color:var(--ti);font-family:var(--tf,system-ui,-apple-system,sans-serif);line-height:1.5;display:flex;justify-content:center}
main{position:relative;z-index:1;width:100%;max-width:460px;padding:36px 18px 48px;text-align:center}
.page-background{position:fixed;inset:0;z-index:0;width:100%;height:100%;object-fit:cover;opacity:.35;pointer-events:none}
.av{width:84px;height:84px;border-radius:50%;margin:0 auto 12px;display:grid;place-items:center;font-size:36px;background:var(--ta);color:var(--tai);overflow:hidden}
.av img{width:100%;height:100%;object-fit:cover}
.cov{height:128px;margin:-36px -18px -42px;overflow:hidden;border-radius:0 0 22px 22px}.cov img{width:100%;height:100%;object-fit:cover}
.srow{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0 0 18px}
.functional-icon{display:inline-block;vertical-align:-3px;flex:none}.srow a,.social-id{font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;text-decoration:none;color:inherit;border:1px solid color-mix(in srgb,var(--ti) 26%,transparent);background:color-mix(in srgb,var(--ti) 8%,transparent);overflow-wrap:anywhere}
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
.blk{margin:0 0 18px;text-align:left;padding:13px;border-radius:16px;border:1px solid color-mix(in srgb,var(--ti) 14%,transparent);background:color-mix(in srgb,var(--ti) 6%,transparent);box-shadow:0 8px 24px -18px color-mix(in srgb,var(--ti) 50%,transparent)}
.lite .blk{box-shadow:none}
.blk h2{font-size:15px;opacity:.75;margin:0 0 10px;text-transform:uppercase;letter-spacing:.6px}
.pb{display:block;text-align:center;text-decoration:none;margin:0 0 10px;padding:13px 16px;font-weight:600;background:var(--ta);color:var(--tai);border-radius:var(--tr,14px)}
.pb.o{background:color-mix(in srgb,var(--ta) 9%,transparent);color:var(--ti);border:1.5px solid var(--ta)}
.pb{overflow-wrap:anywhere;box-shadow:inset 0 1px 0 color-mix(in srgb,var(--tai) 16%,transparent)}
.link-grid,.section-grid,.photo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.link-grid .pb,.section-grid .card{margin:0;min-width:0}
.section-item{align-items:stretch;flex-direction:column;overflow-wrap:anywhere}
.photo,.section-image,.aptbanner-image{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:10px}
.video-frame{display:block;width:100%;border:0;border-radius:12px;margin:0 0 8px;background:#13131a}
.yt-player{aspect-ratio:16/9;min-width:200px;min-height:200px}
.tt-player{aspect-ratio:9/16;max-height:72svh;min-height:250px}
.aptbanner-image{margin-bottom:8px}
@media(max-width:340px){.link-grid,.section-grid{grid-template-columns:1fr}}
.card{display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit;padding:12px;border-radius:12px;border:1px solid color-mix(in srgb,var(--ti) 22%,transparent);background:color-mix(in srgb,var(--ti) 7%,transparent);margin-bottom:9px}
.card i{font-style:normal;font-weight:800;font-size:18px;color:var(--ta);min-width:42px;text-align:center;line-height:1.1}
.card small{display:block;opacity:.75;font-size:13px}
.tag{display:inline-block;margin-top:4px;font-size:12px;color:var(--ta);font-weight:600}
.code{margin:0;padding:12px;border-radius:10px;background:rgba(13,17,23,.82);color:#e6edf3;font:12px/1.5 ui-monospace,monospace;overflow-x:auto}
footer{margin-top:28px;font-size:12px;opacity:.65;text-align:center}
footer a{color:inherit}
.wm{position:fixed;right:14px;bottom:14px;z-index:20;display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;font:700 12px/1.2 system-ui,sans-serif;color:#fff;background:rgba(12,9,32,.86);border:1px solid rgba(255,255,255,.28);box-shadow:0 8px 20px -6px rgba(0,0,0,.6);text-decoration:none}
.wm b{color:#ff5fa2}

/* Fixed theme tokens preserve user's niche accent/canvas choices; layouts change section geometry. */
.surface-pastel .blk{background:color-mix(in srgb,var(--ta) 12%,transparent);border-color:color-mix(in srgb,var(--ta) 30%,transparent)}
.surface-clay .blk{border-radius:24px;box-shadow:0 7px 0 -3px color-mix(in srgb,var(--ti) 14%,transparent),inset 0 1px 2px color-mix(in srgb,var(--ti) 14%,transparent)}
.surface-matte .blk{background:color-mix(in srgb,var(--ti) 10%,transparent);box-shadow:none;border-radius:7px}
.surface-abstract .blk{background:linear-gradient(135deg,color-mix(in srgb,var(--ta) 17%,transparent),color-mix(in srgb,var(--ti) 5%,transparent));border-radius:20px}
.surface-doodle .blk{border-style:dashed;border-width:2px;background:color-mix(in srgb,var(--ti) 4%,transparent);box-shadow:none}
.profile-head{min-width:0}.page-sections{min-width:0}.page-sections>*{min-width:0;overflow-wrap:anywhere}
.tpl-free-portrait .av{width:114px;height:114px}
.tpl-free-stack .profile-head{text-align:left;padding:18px;border:1px solid color-mix(in srgb,var(--ti) 18%,transparent);border-radius:16px;margin-bottom:16px}
.tpl-free-stack .srow{justify-content:flex-start;margin-bottom:0}.tpl-free-stack .av{margin-left:0}
.tpl-free-grid main{max-width:580px}.tpl-free-grid .page-sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tpl-free-grid .blk{margin:0}
.tpl-free-grid .blk:has(.video-frame,.local-video){grid-column:1/-1}
.tpl-xrv-pastel .profile-head{padding:20px 12px;background:color-mix(in srgb,var(--ta) 12%,transparent);border-radius:36px;margin-bottom:18px}
.tpl-xrv-pastel .av{width:104px;height:104px}
.tpl-xrv-clay main{max-width:530px}.tpl-xrv-clay .page-sections .blk:nth-child(even){margin-left:12px}.tpl-xrv-clay .page-sections .blk:nth-child(odd){margin-right:12px}.tpl-xrv-clay .av{border-radius:27%}
.tpl-xrv-matte .profile-head{text-align:left;border-bottom:1px solid color-mix(in srgb,var(--ti) 35%,transparent);margin-bottom:20px}.tpl-xrv-matte .av{margin:0 0 10px;width:64px;height:64px;border-radius:4px}.tpl-xrv-matte .srow{justify-content:flex-start}
.tpl-xrv-abstract main{max-width:620px}.tpl-xrv-abstract .page-sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tpl-xrv-abstract .blk{margin:0}.tpl-xrv-abstract .blk:nth-child(3n+1),.tpl-xrv-abstract .blk:has(.video-frame,.local-video,.apt,.dj-showcase),.tpl-xrv-abstract .apt,.tpl-xrv-abstract .dj-showcase{grid-column:1/-1}
.tpl-xrv-doodle .profile-head{border:2px dashed color-mix(in srgb,var(--ta) 70%,transparent);border-radius:26px 10px 28px 12px;padding:20px;margin-bottom:22px}.tpl-xrv-doodle .blk:nth-child(even){border-radius:25px 8px 20px 12px}.tpl-xrv-doodle .blk:nth-child(odd){border-radius:8px 24px 12px 28px}
.tpl-xlv-atelier main,.tpl-xlv-editorial main{max-width:880px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:26px;align-items:start}
.tpl-xlv-atelier .profile-head{text-align:left;position:sticky;top:24px}.tpl-xlv-atelier .av{margin-left:0;width:120px;height:120px;border-radius:30%}.tpl-xlv-atelier .srow{justify-content:flex-start}
.tpl-xlv-mosaic main{max-width:750px}.tpl-xlv-mosaic .page-sections{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.tpl-xlv-mosaic .blk{margin:0}.tpl-xlv-mosaic .blk:first-child,.tpl-xlv-mosaic .blk:has(.video-frame,.local-video),.tpl-xlv-mosaic .apt,.tpl-xlv-mosaic .dj-showcase{grid-column:1/-1}.tpl-xlv-mosaic .blk:nth-child(4n+2){grid-column:span 2}
.tpl-xlv-gallery main{max-width:820px}.tpl-xlv-gallery .av{width:140px;height:140px;border-radius:20px}.tpl-xlv-gallery .photo-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.tpl-xlv-gallery .section-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.tpl-xlv-gallery .page-sections .blk{padding:20px}
.tpl-xlv-editorial .profile-head{text-align:left;border-top:4px solid var(--ta);padding-top:18px}.tpl-xlv-editorial .av{width:100%;height:auto;aspect-ratio:1/1;border-radius:3px;margin-bottom:18px}.tpl-xlv-editorial .srow{justify-content:flex-start}.tpl-xlv-editorial h1{font-family:Georgia,serif;font-size:36px}.tpl-xlv-editorial .blk h2{font-family:Georgia,serif;text-transform:none;font-size:22px;letter-spacing:0}
.tpl-xlv-arcade main{max-width:660px}.tpl-xlv-arcade .profile-head{padding:22px;border:2px solid var(--ta);border-radius:8px;box-shadow:5px 5px 0 var(--ta);margin-bottom:22px}.tpl-xlv-arcade .page-sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.tpl-xlv-arcade .blk{margin:0;border-radius:6px}.tpl-xlv-arcade .blk:nth-child(3n),.tpl-xlv-arcade .blk:has(.video-frame,.local-video),.tpl-xlv-arcade .apt,.tpl-xlv-arcade .dj-showcase{grid-column:1/-1}
.tpl-xlv-atelier footer,.tpl-xlv-editorial footer{grid-column:1/-1}
.tpl-free-stack .cov,.tpl-xrv-pastel .cov,.tpl-xrv-doodle .cov,.tpl-xlv-arcade .cov{margin:0 0 12px;border-radius:12px}
.tpl-xlv-atelier .cov,.tpl-xlv-editorial .cov{margin:0 0 12px;border-radius:12px}
.media-item{display:grid;gap:8px;padding:12px;border:1px solid color-mix(in srgb,var(--ti) 18%,transparent);border-radius:12px;margin:8px 0}
.media-item p{margin:0;font-size:13px}.media-fallback{display:block;color:inherit;font-size:12px;overflow-wrap:anywhere}
audio,.local-video{display:block;width:100%;max-width:100%}.local-video{aspect-ratio:16/9;border-radius:12px;background:#090909}
.lite .blk{box-shadow:none}
@media(max-width:640px){.tpl-xlv-atelier main,.tpl-xlv-editorial main{display:block;max-width:460px}.tpl-xlv-atelier .profile-head{position:static}.tpl-xlv-editorial .av{width:110px}.tpl-xlv-mosaic .page-sections{grid-template-columns:repeat(2,minmax(0,1fr))}.tpl-xlv-gallery .photo-grid,.tpl-xlv-gallery .section-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.tpl-xlv-atelier .profile-head,.tpl-xlv-editorial .profile-head{margin-bottom:18px}}
@media(max-width:420px){.tpl-free-grid .page-sections,.tpl-xrv-abstract .page-sections,.tpl-xlv-mosaic .page-sections,.tpl-xlv-arcade .page-sections{grid-template-columns:1fr}.tpl-xlv-mosaic .blk:nth-child(4n+2){grid-column:auto}}


/* Optional niche editions. Block-level grid/list and border overrides remain authoritative. */
.tpl-xrv-niche-dj main{max-width:760px}.tpl-xrv-niche-dj .profile-head{text-align:left;border-bottom:2px solid var(--ta);padding:24px 0;margin-bottom:24px;position:relative}.tpl-xrv-niche-dj h1{font-size:clamp(36px,9vw,74px);line-height:1;letter-spacing:-.07em;text-transform:uppercase}.tpl-xrv-niche-dj .av{margin:0 0 18px;border-radius:8px;width:96px;height:96px}.tpl-xrv-niche-dj .srow{justify-content:flex-start}.tpl-xrv-niche-dj .cov{margin:0 0 18px;border-radius:8px}
.tpl-xrv-niche-dev main{max-width:900px;text-align:left}.tpl-xrv-niche-dev .profile-head{border-left:3px solid var(--ta);padding:16px 20px;margin-bottom:28px}.tpl-xrv-niche-dev .av{margin-left:0;border-radius:8px}.tpl-xrv-niche-dev .srow{justify-content:flex-start}.tpl-xrv-niche-dev .blk{box-shadow:none;border-radius:5px;background:transparent}.tpl-xrv-niche-dev .card{border-radius:4px;border-left:2px solid var(--ta)}.tpl-xrv-niche-dev .cov{margin:0 0 12px;border-radius:4px}.tpl-xrv-niche-dev h1{font-family:ui-monospace,monospace;font-size:clamp(26px,5vw,42px)}
.tpl-xrv-niche-yt main{max-width:790px}.tpl-xrv-niche-yt .profile-head{text-align:left;padding-bottom:12px;display:flow-root}.tpl-xrv-niche-yt .av{float:left;margin:0 18px 8px 0;border-radius:50%}.tpl-xrv-niche-yt .srow{justify-content:flex-start}.tpl-xrv-niche-yt h1{font-size:clamp(26px,5vw,42px)}.tpl-xrv-niche-yt .cov{height:clamp(135px,24vw,240px);margin:0 0 18px;border-radius:12px}.tpl-xrv-niche-yt .blk{clear:both;padding:18px;border-radius:10px}.tpl-xrv-niche-yt .video-frame{background:#000;border-radius:4px}
.tpl-xrv-niche-sm main{max-width:660px}.tpl-xrv-niche-sm .profile-head{padding:28px 8px 16px;border-bottom:1px solid color-mix(in srgb,var(--ti) 40%,transparent)}.tpl-xrv-niche-sm h1{font-family:Georgia,serif;font-weight:400;font-size:clamp(42px,9vw,64px);line-height:1.05}.tpl-xrv-niche-sm .av{width:112px;height:148px;border-radius:50% 50% 8% 8%}.tpl-xrv-niche-sm .cov{height:180px;margin:0 0 -60px;border-radius:80px 80px 6px 6px}.tpl-xrv-niche-sm .blk{border-radius:26px 26px 10px 10px}.tpl-xrv-niche-sm .photo{aspect-ratio:3/4}.tpl-xrv-niche-sm .video-frame.tt-player{width:min(100%,350px);margin-inline:auto}
.tpl-xrv-niche-gm main{max-width:800px;text-align:left}.tpl-xrv-niche-gm .profile-head{border:2px solid var(--ta);border-radius:5px;padding:22px;margin-bottom:22px;box-shadow:5px 5px 0 color-mix(in srgb,var(--ta) 45%,transparent)}.tpl-xrv-niche-gm h1{font-style:italic;text-transform:uppercase;font-size:clamp(28px,6vw,48px)}.tpl-xrv-niche-gm .av{margin-left:0;border-radius:12px}.tpl-xrv-niche-gm .srow{justify-content:flex-start}.tpl-xrv-niche-gm .cov{margin:0 0 12px;border-radius:4px}.tpl-xrv-niche-gm .blk{border-radius:3px;border-left:3px solid var(--ta);box-shadow:none}.tpl-xrv-niche-gm .pb{border-radius:3px}
.tpl-xrv-niche-apartment main{max-width:920px;text-align:left}.tpl-xrv-niche-apartment .profile-head{padding-bottom:18px;border-bottom:1px solid var(--ta);margin-bottom:24px}.tpl-xrv-niche-apartment h1{font:400 clamp(34px,7vw,58px)/1.08 Georgia,serif}.tpl-xrv-niche-apartment .av{margin:0 0 14px;width:58px;height:58px;border-radius:2px}.tpl-xrv-niche-apartment .cov{height:clamp(170px,32vw,340px);margin:0 0 18px;border-radius:2px}.tpl-xrv-niche-apartment .srow{justify-content:flex-start}.tpl-xrv-niche-apartment .blk{padding:18px;border-radius:8px}.tpl-xrv-niche-apartment .aptbanner-image{aspect-ratio:16/9;border-radius:4px}
.video-frame.tt-player{width:min(100%,420px);margin-inline:auto;max-height:none}.video-frame.yt-player{min-width:0;min-height:0}
.tpl-xrv-niche-apartment .aptunits{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}.tpl-xrv-niche-apartment .aptunit{border:1px solid color-mix(in srgb,var(--ti) 25%,transparent);padding:14px;border-radius:5px}.tpl-xrv-niche-apartment .aptprices{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin:12px 0}.tpl-xrv-niche-apartment .aptprices>div{display:grid;border-top:1px solid var(--ta);padding:8px 0}.tpl-xrv-niche-apartment .aptunithead{display:flex;justify-content:space-between;gap:8px}.tpl-xrv-niche-apartment .aptunithead small{display:block}.tpl-xrv-niche-apartment .apttype{font-size:10px;letter-spacing:.08em}
@media(min-width:740px){.tpl-xrv-niche-dev main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:24px;align-items:start}.tpl-xrv-niche-dev .profile-head{position:sticky;top:30px}.tpl-xrv-niche-dev footer{grid-column:1/-1}.tpl-xrv-niche-dj .profile-head{display:grid;grid-template-columns:110px 1fr;column-gap:24px}.tpl-xrv-niche-dj .profile-head .cov{grid-column:1/-1}.tpl-xrv-niche-dj .profile-head .av{grid-row:span 3}.tpl-xrv-niche-dj .bio,.tpl-xrv-niche-dj .srow{grid-column:2}.tpl-xrv-niche-yt .profile-head{padding-bottom:24px;border-bottom:1px solid color-mix(in srgb,var(--ti) 24%,transparent)}}
@media(max-width:640px){.tpl-xrv-niche-dev .profile-head{padding:12px}.tpl-xrv-niche-gm .profile-head{padding:15px}}

@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
/* Studio appearance options are opt-in and do not change existing published documents. */
.profile-head:has(.cov){isolation:isolate}
.profile-head .cov{position:relative;z-index:0}
.cov-default{background:linear-gradient(125deg,var(--ta),#6d28d9 62%,#0ea5e9)}
.profile-head:has(.cov) .av{position:relative;z-index:1}
:root .profile-head .cov{margin-bottom:-30px}
:root .profile-head .cov img{display:block}
.buttons-rounded .page-sections .pb{border-radius:16px}
.buttons-pill .page-sections .pb{border-radius:999px}
.buttons-square .page-sections .pb{border-radius:4px}
.sections-soft .page-sections .blk{border-radius:16px}
.sections-round .page-sections .blk{border-radius:28px}
.sections-square .page-sections .blk{border-radius:4px}
.section-item b,.section-item small{color:var(--item-color,currentColor)}
.section-item.section-photo-cover{position:relative;overflow:hidden;min-height:clamp(155px,42cqi,260px);justify-content:flex-end;color:white;background:#17101d;border-radius:12px;padding:14px}.section-cover{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit}.section-photo-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#08061110 0%,#080611aa 65%,#080611ee 100%);pointer-events:none}.section-photo-cover>div{position:relative;z-index:1}.section-photo-cover b,.section-photo-cover small{color:var(--item-color,#fff)}
.section-items.design-cards{display:grid;grid-template-columns:1fr;gap:8px}
.section-items.design-bento{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.design-bento .section-item:first-child{grid-column:1/-1}
.section-items.design-editorial{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.design-editorial .section-item:first-child{grid-column:1/-1;font-size:1.22em}
.section-items.design-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.design-gallery .section-image{aspect-ratio:1;object-fit:cover}.design-gallery .section-item:nth-child(3n+1){grid-column:1/-1}
.section-items.design-horizontal{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.design-horizontal .section-item{min-width:0}.section-track{display:flex;overflow-x:auto;gap:8px;scroll-snap-type:x mandatory;scrollbar-width:thin;min-width:0}.section-track>.section-item{flex:0 0 min(82%,280px);scroll-snap-align:start;margin:0;min-width:0}
.section-items.design-custom{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:minmax(74px,auto);gap:8px}.design-custom .section-item{grid-column:span var(--item-col,3);grid-row:span var(--item-row,1);min-width:0}
/* Actual Studio section shapes; responsive geometry without WebGL or repeated glass. */
.section-items.design-stage-3d,.section-items.design-countdown,.section-items.design-flowchart,.section-items.design-metrics{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}
.design-stage-3d .section-item:first-child{min-height:180px;display:grid;align-content:center;text-align:center;background:radial-gradient(ellipse at 50% 30%,color-mix(in srgb,var(--ta) 31%,transparent),#100d1c);border-color:var(--ta);color:#fff;border-radius:18px}
.design-stage-3d .section-item:first-child b{display:block;font:900 clamp(32px,9cqi,70px)/.96 var(--tf,system-ui);text-transform:uppercase;color:#fff;letter-spacing:-.04em;transform:perspective(600px) rotateX(12deg) rotateY(-9deg);text-shadow:1px 1px 0 #c91878,2px 2px 0 #a91367,3px 3px 0 #8a0f55,4px 4px 0 #6b0b43,5px 5px 0 #4d0731,0 12px 24px #0007;overflow-wrap:anywhere}
.design-flowchart{counter-reset:steps}.design-flowchart .section-item{counter-increment:steps;position:relative;padding-left:42px}.design-flowchart .section-item::before{content:counter(steps,decimal-leading-zero);position:absolute;left:12px;top:12px;font-weight:800;color:var(--ta)}
.design-metrics{grid-template-columns:repeat(2,minmax(0,1fr))!important}.design-metrics .section-item{margin:0}.design-metrics b{font-size:clamp(18px,4.5cqi,36px);font-weight:900;color:var(--ta)}
.stage-countdown{display:grid;gap:12px;text-align:center;padding:18px 10px;margin:0 0 12px;border-bottom:1px solid color-mix(in srgb,var(--ta) 35%,transparent)}
.stage-countdown strong{font:800 clamp(25px,6cqi,56px)/1.1 ui-monospace,monospace;color:var(--ta);overflow-wrap:anywhere}.stage-countdown time{font-size:12px;opacity:.8}
@media(max-width:340px){.design-metrics{grid-template-columns:1fr!important}}
/* Full bento layouts use the same 6-column geometry as Studio on 4/5 real tiles. */
.design-bento:has(>.section-item:nth-child(5):last-child),.design-editorial:has(>.section-item:nth-child(5):last-child),.design-gallery:has(>.section-item:nth-child(4):last-child){grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:repeat(3,minmax(86px,auto))}
.design-bento:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(1){grid-column:1/5;grid-row:1/3}
.design-bento:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(2){grid-column:5/7;grid-row:1}
.design-bento:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(3){grid-column:5/7;grid-row:2}
.design-bento:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(4){grid-column:1/3;grid-row:3}
.design-bento:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(5){grid-column:3/7;grid-row:3}
.design-editorial:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(1){grid-column:1/7;grid-row:1}
.design-editorial:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(2){grid-column:1/3;grid-row:2/4}
.design-editorial:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(3){grid-column:3/7;grid-row:2}
.design-editorial:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(4){grid-column:3/5;grid-row:3}
.design-editorial:has(>.section-item:nth-child(5):last-child)>.section-item:nth-child(5){grid-column:5/7;grid-row:3}
.design-gallery:has(>.section-item:nth-child(4):last-child)>.section-item:nth-child(1){grid-column:1/4;grid-row:1}
.design-gallery:has(>.section-item:nth-child(4):last-child)>.section-item:nth-child(2){grid-column:4/7;grid-row:1/3}
.design-gallery:has(>.section-item:nth-child(4):last-child)>.section-item:nth-child(3){grid-column:1/4;grid-row:2/4}
.design-gallery:has(>.section-item:nth-child(4):last-child)>.section-item:nth-child(4){grid-column:4/7;grid-row:3}
@container(max-width:350px){.design-bento:has(>.section-item:nth-child(5):last-child),.design-editorial:has(>.section-item:nth-child(5):last-child),.design-gallery:has(>.section-item:nth-child(4):last-child){grid-template-columns:1fr;grid-template-rows:auto}.design-bento>.section-item,.design-editorial>.section-item,.design-gallery>.section-item{grid-column:1/-1!important;grid-row:auto!important}}
[data-finish=none],[data-finish=none] .card{background:transparent;box-shadow:none;border-color:transparent;backdrop-filter:none}
[data-finish=solid],[data-finish=solid] .card{background:color-mix(in srgb,var(--ti) 12%,transparent);box-shadow:none;backdrop-filter:none}
[data-finish=soft],[data-finish=soft] .card{background:color-mix(in srgb,var(--ti) 10%,transparent);border-color:color-mix(in srgb,var(--ti) 22%,transparent);backdrop-filter:none}
[data-finish=neon],[data-finish=neon] .card{background:color-mix(in srgb,var(--ta) 12%,transparent);border-color:var(--ta);box-shadow:0 0 18px -8px var(--ta);backdrop-filter:none}
html:not(.lite) .blk[data-finish=soft],html:not(.lite) .blk[data-finish=neon]{backdrop-filter:blur(6px)}
[data-finish=minimal],[data-finish=minimal] .card{background:transparent;border-style:dashed;box-shadow:none;backdrop-filter:none}
@media(max-width:340px){.section-items.design-custom .section-item{grid-column:1/-1}.section-items.design-bento,.section-items.design-editorial,.section-items.design-gallery{grid-template-columns:1fr}}

@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}


/* Responsive public layout: no viewport-sized cards inside a narrower column. */
html,body{min-width:0;max-width:100%;margin:0}
body{min-height:100svh;display:block}
.page-viewport{container:page / inline-size;width:100%;max-width:100%;margin-inline:auto;position:relative;z-index:1}
.page-viewport>main{width:100%;max-width:980px;margin-inline:auto;padding:clamp(16px,3cqi,36px) clamp(12px,3cqi,28px) max(40px,env(safe-area-inset-bottom));min-width:0}
.page-viewport>main>*{min-width:0}
.profile-head{min-width:0;max-width:100%;overflow-wrap:anywhere;padding-block:14px;margin-bottom:20px}
.profile-head h1{font-size:clamp(24px,5cqi,40px);line-height:1.14;overflow-wrap:anywhere}
:root .profile-head .cov{width:100%;max-width:100%;height:auto;aspect-ratio:3.4/1;min-height:82px;max-height:240px;margin:0 0 -28px;border-radius:18px;overflow:hidden}
:root .profile-head .cov img{width:100%;height:100%;object-fit:cover}
:root .profile-head .av{flex:none;max-width:100%;height:84px;width:84px;overflow:hidden}
:root .profile-head .av img{display:block;width:100%;height:100%;object-fit:cover}
.page-sections{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start;min-width:0}
.page-sections>.blk{margin:0;max-width:100%;min-width:0;overflow-wrap:anywhere}
.blk{padding:clamp(12px,2.5cqi,20px);min-width:0;container-type:inline-size}
.blk h2{font-size:clamp(14px,2.8cqi,18px);line-height:1.3}
.blk :is(img,video,iframe,audio,pre,form,input,button,svg){max-width:100%}
.blk :is(.card,.section-item,.media-item,.aptunit,.aptbanner,.lead,.lpcard){min-width:0;max-width:100%;overflow-wrap:anywhere}
.blk :is(.card,.aptunithead)>*{min-width:0}
.lead{grid-template-columns:minmax(0,1fr);width:100%;min-width:0}
.lead>*{min-width:0;max-width:100%}.lead input{width:100%;min-width:0;max-width:100%;box-sizing:border-box}
.link-grid>.pb:last-child:nth-child(odd){grid-column:1/-1}
.blk .pb{min-height:44px;display:flex;align-items:center;justify-content:center;gap:5px;line-height:1.35;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.blk .section-item b,.blk .section-item small,.blk .card b{overflow-wrap:anywhere}
.video-frame,.yt-player,.tt-player,.local-video{min-width:0;max-width:100%;min-height:0;height:auto}
.yt-player{aspect-ratio:16/9}.tt-player{aspect-ratio:9/16;max-height:72svh;width:min(100%,420px);margin-inline:auto}
.code{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%}
.aptbanners,.aptunits{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:12px;min-width:0;overflow:visible}
.aptbanner,.aptunit{min-width:0;max-width:100%;padding:clamp(10px,2cqi,16px);border:1px solid color-mix(in srgb,var(--ti) 22%,transparent);border-radius:12px;background:color-mix(in srgb,var(--ti) 7%,transparent);overflow-wrap:anywhere}
.aptbanner{display:grid;gap:6px}.aptunithead{display:flex;flex-wrap:wrap;align-items:start;justify-content:space-between;gap:7px}.apttype{flex:none}
.aptprices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr));gap:7px}.aptprices>div{min-width:0;padding:7px;overflow-wrap:anywhere}
.aptprices strong{font-size:clamp(12px,3.8cqi,15px)}
.layout-full .page-sections{gap:clamp(16px,3cqi,28px)}.layout-flow .page-sections{gap:10px}
.layout-full .page-sections>.blk{min-height:0;display:block}
.layout-full .profile-head,.layout-full .page-sections>.blk{scroll-margin-top:20px}
.layout-full .profile-head{padding-top:16px}
@container page (min-width:740px){
  .page-viewport>main{padding-top:32px}
  .profile-head{padding-block:22px}
  .profile-head .av{width:108px;height:108px}
  .page-sections{gap:18px}
  .tpl-xrv-niche-apartment .page-viewport>main{max-width:1080px}
  .tpl-xrv-niche-apartment .aptunits{grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr))}
}
@container page (min-width:900px){
 .tpl-xlv-atelier .page-viewport>main,.tpl-xlv-editorial .page-viewport>main,.tpl-xrv-niche-dev .page-viewport>main{display:grid;grid-template-columns:minmax(245px, .85fr) minmax(0,1.65fr);gap:24px;align-items:start}
 .tpl-xlv-atelier .profile-head,.tpl-xrv-niche-dev .profile-head{position:static}
 .tpl-xlv-atelier footer,.tpl-xlv-editorial footer,.tpl-xrv-niche-dev footer{grid-column:1/-1}
}
@container page (max-width:899px){
 .page-viewport>main{display:block;max-width:840px}
 .profile-head{position:static!important;top:auto!important}
 .tpl-xrv-niche-dj .profile-head{display:block}
}
@container page (max-width:640px){
 .page-viewport>main{display:block;max-width:560px;padding:14px 12px max(36px,env(safe-area-inset-bottom))}
 .profile-head{position:static!important;margin-bottom:14px;padding-inline:12px}
 :root .profile-head .cov{border-radius:14px;aspect-ratio:2.8/1;min-height:82px;margin-bottom:-24px}
 :root .profile-head .av{width:80px;height:80px}
 .page-sections{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px}
 .page-sections>.blk{grid-column:1/-1!important;margin-inline:0!important}
 .tpl-xrv-clay .page-sections .blk:nth-child(n){margin-inline:0}
 .tpl-xlv-editorial .profile-head .av{width:80px;height:80px}
 .tpl-xrv-niche-dj .profile-head,.tpl-xlv-atelier .profile-head,.tpl-xrv-niche-dev .profile-head{display:block}
}
@container page (max-width:370px){
 .page-viewport>main{padding-inline:8px}
 .profile-head{padding-inline:8px}
 .link-grid,.section-grid,.photo-grid,.lpgrid,.lprow,.section-items.design-bento,.section-items.design-editorial,.section-items.design-gallery,.section-items.design-custom{grid-template-columns:minmax(0,1fr)!important}
 .section-items.design-custom .section-item,.section-items.design-gallery .section-item:nth-child(n),.section-items.design-bento .section-item:first-child,.section-items.design-editorial .section-item:first-child{grid-column:1/-1!important;grid-row:auto!important}
 .aptprices{grid-template-columns:minmax(0,1fr)}
 .profile-head h1{font-size:clamp(21px,7cqi,29px)}
 .srow{gap:4px}.srow a,.social-id{max-width:100%}
}
@container (max-width:350px){.link-grid,.section-grid,.photo-grid,.lprow,.lpgrid,.section-items.design-bento,.section-items.design-editorial,.section-items.design-gallery,.section-items.design-custom{grid-template-columns:minmax(0,1fr)!important}.section-items.design-custom .section-item{grid-column:1/-1!important;grid-row:auto!important}}
@media(horizontal-viewport-segments:2){body:not(.render-preview) .page-viewport{width:env(viewport-segment-width 0 0,100vw);margin-inline:0}}
@media(prefers-reduced-motion:reduce){.page-viewport *{animation:none!important;transition:none!important}}
/* Safe, responsive viewer. It changes the actual renderer container, not a scaled image. */
@font-face{font-family:"Preview Jakarta";src:url("/fonts/jakarta.woff2") format("woff2");font-weight:400 700;font-display:swap}
@font-face{font-family:"Preview Bricolage";src:url("/fonts/bricolage.woff2") format("woff2");font-weight:400 800;font-display:swap}
.render-preview{background:radial-gradient(ellipse at 12% 4%,#b52f7866,transparent 40%),radial-gradient(ellipse at 95% 35%,#6737ba88,transparent 46%),radial-gradient(ellipse at 76% 95%,#147c9260,transparent 45%),#080618;color:#f8f6ff;padding:12px clamp(10px,2vw,24px) 24px}
.preview-brand{display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;margin-bottom:16px;border-bottom:1px solid #ffffff26;color:#c4bdeb}
.preview-brand a{border:0!important;background:transparent!important;padding:0!important;font-family:"Preview Bricolage",system-ui,sans-serif;font-size:27px!important;letter-spacing:-.05em;min-height:36px!important}
.preview-brand img{object-fit:contain}.preview-brand span{font-size:11px;font-weight:700}
.device-preview .page-viewport{background:var(--tb);min-height:100svh}
.device-preview .page-viewport :is(a,button,input){pointer-events:none}

.render-preview .page-viewport{position:relative;background:var(--tb);color:var(--ti);min-height:100vh;box-shadow:0 0 0 1px #ffffff24}
.preview-toolbar{position:relative;z-index:2;max-width:1180px;margin:0 auto 16px;padding:18px clamp(12px,3vw,28px);font-family:"Preview Jakarta",system-ui,sans-serif;color:#f7f3ff;background:linear-gradient(145deg,#ffffff19,#ffffff07);border:1px solid #ffffff32;border-radius:24px;box-shadow:0 12px 30px #0003}
.preview-toolbar h2{font-family:"Preview Bricolage",system-ui,sans-serif;font-size:clamp(19px,3vw,28px);margin:0 0 6px}.preview-toolbar p{font-size:12px;line-height:1.4;margin:0 0 10px;color:#c5bde0}
.preview-toolbar nav,.preview-widths{display:flex;flex-wrap:wrap;gap:6px;min-width:0;margin:0 0 10px}
.preview-toolbar a,.preview-widths label{display:inline-flex;align-items:center;gap:5px;justify-content:center;min-height:40px;padding:7px 11px;color:#f8f5ff;text-decoration:none;border:1px solid #ffffff30;border-radius:999px;background:#ffffff0d;font-size:12px;overflow-wrap:anywhere}
.preview-toolbar a[aria-current],.preview-widths label:has(input:checked){background:linear-gradient(115deg,#e72b90,#7c3aed);border-color:#ecb4ff}
.preview-widths{padding:0;border:0}.preview-widths legend{font-size:12px;margin-bottom:6px;color:#c5bde0}
.preview-widths input{accent-color:#8055f4}
.render-preview:has(#pv-280:checked) .page-viewport{max-width:280px}
.render-preview:has(#pv-390:checked) .page-viewport{max-width:390px}
.render-preview:has(#pv-540:checked) .page-viewport{max-width:540px}
.render-preview:has(#pv-768:checked) .page-viewport{max-width:768px}
.render-preview:has(#pv-1024:checked) .page-viewport{max-width:1024px}
.render-preview:has(#pv-desktop:checked) .page-viewport{max-width:1440px}
.render-preview .page-background{position:absolute;inset:0;max-height:100%}.render-preview .wm{position:absolute}
/* Full mode represents discrete landing-page screens; compact flow remains unchanged.
   Long screens may grow, and proximity snapping never traps overflow content. */
html.layout-full{scroll-snap-type:y proximity;scroll-padding-top:0}
.layout-full .page-viewport>main{display:block;min-width:0}
.layout-full .page-sections{grid-template-columns:minmax(0,1fr)!important;gap:0!important}
.layout-full .profile-head,.layout-full .page-sections>.blk{box-sizing:border-box;min-height:100svh;min-width:0;margin:0!important;padding:clamp(18px,4cqi,32px);scroll-snap-align:start;scroll-margin-top:0;position:relative;overflow:clip;isolation:isolate;align-content:center}
.layout-full .profile-head{display:block;position:relative!important;top:auto!important}
.layout-full .page-sections>.blk{grid-column:1/-1!important;display:block}
.layout-full .profile-links{display:flow-root;max-width:100%;width:100%;margin:15px auto 0}
.layout-full .profile-links>.blk{margin:0;background:transparent;border:0;box-shadow:none;padding:0}
.layout-full.buttons-pill .profile-links .pb{border-radius:999px}
.layout-full.buttons-rounded .profile-links .pb{border-radius:16px}
.layout-full.buttons-square .profile-links .pb{border-radius:4px}
.layout-full .page-viewport>main{padding-block:0}
.layout-full .page-viewport>main>footer{padding-block:14px;scroll-snap-align:end}
html.layout-full:has(.render-preview){scroll-snap-type:none}


`.trim();

// Countdown is a bounded, local-only fixed script; no network or notification permission.
export const COUNTDOWN_SCRIPT_HASH = "sha256-2REr8sUv3UAHASsAL+cr3WOrMW16RZFqUy4cfECUKC0=";
const COUNTDOWN_SCRIPT = "(()=>{const nodes=[...document.querySelectorAll(\"[data-sw-countdown]\")];let timer;const update=()=>{let pending=false;for(const n of nodes){const sec=Math.max(0,Math.ceil((Date.parse(n.dataset.swCountdown)-Date.now())/1000));if(!Number.isFinite(sec))continue;pending||=sec>0;const d=Math.floor(sec/86400),h=Math.floor(sec/3600)%24,m=Math.floor(sec/60)%60;const pad=x=>String(x).padStart(2,\"0\");n.textContent=sec?[(d?d+\" hari \":\"\")+pad(h),pad(m),pad(sec%60)].join(\":\"):\"Waktu acara tiba\"}if(!pending&&timer)clearInterval(timer)};update();if(nodes.some(n=>Date.parse(n.dataset.swCountdown)>Date.now()))timer=setInterval(update,1000);document.addEventListener(\"visibilitychange\",update)})();";
function countdownMarkup(at:string,title:string,now:number):string {
  const start=new Date(at),end=new Date(start.getTime()+3600000);
  const sec=Math.max(0,Math.ceil((start.getTime()-now)/1000));
  const pad=(v:number)=>String(v).padStart(2,"0");
  const count=sec?[(Math.floor(sec/86400)?Math.floor(sec/86400)+" hari ":"")+pad(Math.floor(sec/3600)%24),pad(Math.floor(sec/60)%60),pad(sec%60)].join(":"):"Waktu acara tiba";
  const format=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  const calendar="https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:title,dates:format(start)+"/"+format(end)}).toString();
  return `<div class="stage-countdown"><time datetime="${escapeHtml(start.toISOString())}">${escapeHtml(new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(start))} WIB</time><strong data-sw-countdown="${escapeHtml(start.toISOString())}">${escapeHtml(count)}</strong><a class="pb o" href="${escapeHtml(calendar)}" rel="noopener noreferrer">Tambahkan ke kalender</a></div>`;
}

// Fixed inline script only; edge CSP authorizes its exact SHA-256, no unsafe-inline.
export const AUTOPLAY_SCRIPT_HASH = "sha256-odWX/o0zlp/Tg/b1u2mmmxQ87fE9Pw2KYQ06UyyX8Gk=";
const AUTOPLAY_SCRIPT = "(()=>{const f=document.querySelector(\"iframe[data-sw-autoplay],video[data-sw-autoplay]\");if(!f)return;const native=f.tagName===\"VIDEO\";const manual=f.dataset.swManual;const load=a=>{if(native){if(a)f.play().catch(()=>{});}else if(a||manual)f.src=a||manual;f.removeAttribute(\"data-sw-autoplay\");f.removeAttribute(\"data-sw-manual\")};if(!(\"IntersectionObserver\" in window)||matchMedia(\"(prefers-reduced-motion: reduce)\").matches||navigator.connection?.saveData){load(null);return}const o=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting&&e.intersectionRatio>0.5)&&document.visibilityState===\"visible\"){load(f.dataset.swAutoplay);o.disconnect()}},{threshold:[0,.51,1]});o.observe(f);document.addEventListener(\"visibilitychange\",()=>{if(document.visibilityState===\"visible\"&&f.hasAttribute(\"data-sw-autoplay\")){o.unobserve(f);o.observe(f)}},{passive:true})})();";

export interface RenderOptions {
  plan?: PlanId;
  now?: number;
  preview?: "sample" | "draft" | "device";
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
  const canvas = doc.theme.canvas && Object.hasOwn(CANVAS_BACKGROUNDS, doc.theme.canvas) ? CANVAS_BACKGROUNDS[doc.theme.canvas] : "";
  const font = doc.theme.font && Object.hasOwn(FONTS, doc.theme.font) ? FONTS[doc.theme.font] : "";
  const template = getTemplate(doc.theme.template);
  const surface = SURFACES.some(x=>x===doc.theme.surface) ? doc.theme.surface : template?.surface;
  const classes = [doc.theme.lite?"lite":"",template?"tpl-"+template.id:"",surface?"surface-"+surface:"",doc.theme.layout?"layout-"+doc.theme.layout:"",doc.theme.buttonShape?"buttons-"+doc.theme.buttonShape:"",doc.theme.sectionShape?"sections-"+doc.theme.sectionShape:""].filter(Boolean).join(" ");
  const editionThemes: Record<Niche,string> = {
    dj:"--tb:#100b13;--ti:#fff4f8;--ta:#ff529d;--tai:#24101e;--tr:6px",
    dev:"--tb:#0a1515;--ti:#e2f3e9;--ta:#74e2b0;--tai:#071c13;--tr:4px;--tf:ui-monospace,monospace",
    yt:"--tb:#191218;--ti:#fff2ee;--ta:#ff6459;--tai:#190b0a;--tr:8px",
    sm:"--tb:#f4dccd;--ti:#381c33;--ta:#9d3b65;--tai:#fff;--tr:999px",
    gm:"--tb:#0b1724;--ti:#edfaff;--ta:#44eaff;--tai:#0b1724;--tr:4px",
    apartment:"--tb:#e7dcca;--ti:#293e34;--ta:#385948;--tai:#fff;--tr:5px"
  };
  const surfaceThemes: Record<string,string> = {pastel:";--tb:#f8e1df;--ti:#362539;--ta:#9c3e75;--tai:#fff9f8",clay:";--tb:#e8e0d5;--ti:#392d26;--ta:#955934;--tai:#fff8eb",matte:";--tb:#22252d;--ti:#f4eee4;--ta:#dfc49d;--tai:#22252d",abstract:";--tb:#152345;--ti:#f5fbff;--ta:#72d7eb;--tai:#152345",doodle:";--tb:#fff0c9;--ti:#252836;--ta:#9b3d45;--tai:#fff9e8"};
  const applySurface=doc.theme.layout&&surface&&(!template?.niche||surface!==template.surface)?surfaceThemes[surface]||"":"";
  const themeStyle = `${template?.niche?editionThemes[doc.niche]:NICHE_THEMES[doc.niche]}${applySurface}${accentOverride}${canvas ? `;--tb:${canvas};--ti:#f7fbff` : ""}${font ? `;--tf:${font}` : ""}`;
  const backgroundSrc = mediaSrc(origin, doc.theme.backgroundAssetId);
  const backgroundHtml = backgroundSrc ? `<img class="page-background" src="${e(backgroundSrc)}" alt="" aria-hidden="true" width="1200" height="1600" decoding="async">` : "";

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

  // Only one automatically playing embedded player at a time. Lite mode remains click-to-play.
  let autoplayAvailable = !doc.theme.lite && !options.preview;
  const renderedBlocks = doc.blocks.map((b) => {
    const auto = autoplayAvailable;
    if (b.type === "video" && b.autoplay !== false && parseVideoEmbed(b.url) || blockHasLocalVideo(b)) autoplayAvailable = false;
    return renderBlock(b, nowMs, slug, origin, auto);
  });
  // In full-screen mode the profile and its first link block form one screen,
  // matching the Studio's first screen. Subsequent blocks keep their own screen.
  const profileLinks = doc.theme.layout==="full" && doc.blocks[0]?.type==="links" ? renderedBlocks.shift()||"" : "";
  const readOnly = (html: string) => options.preview ? html.replace(/href="[^"]*"/g,'href="#preview-readonly"').replace(/action="[^"]*"/g,'action="#preview-readonly"').replace(/type="submit"/g,'type="button"').replace(/<iframe class="soundcloud-player"[^>]*><\/iframe>/g,'<div class="soundcloud-placeholder" role="img" aria-label="Pratinjau SoundCloud"><b>SoundCloud</b><small>Player aktif pada halaman terbit.</small></div>').replace(/<iframe class="([^"]+)"[^>]*><\/iframe>/g,'<div class="$1" role="img" aria-label="Pratinjau video">Pratinjau video</div>') : html;
  const blocksHtml = readOnly(renderedBlocks.join(""));
  const sample=options.preview==="sample"||options.preview==="device"?`${origin}/assets/niche-${doc.niche}.svg`:null;
  const coverSrc = mediaSrc(origin, doc.profile.coverAssetId) || sample;
  const cropStyle = (c: typeof doc.profile.avatarCrop) => c ? ` style="object-position:${c.x}% ${c.y}%;transform-origin:${c.x}% ${c.y}%;transform:scale(${c.zoom/100})"` : "";
  const coverHtml = coverSrc ? `<div class="cov"><img src="${e(coverSrc)}" alt="" width="460" height="128" decoding="async"${cropStyle(doc.profile.coverCrop)}></div>` : doc.theme.layout ? `<div class="cov cov-default" aria-hidden="true"></div>` : "";
  const avSrc = mediaSrc(origin, doc.profile.avatarAssetId) || sample;
  const avHtml = avSrc
    ? `<div class="av"><img src="${e(avSrc)}" alt="${name}" width="84" height="84" decoding="async"${cropStyle(doc.profile.avatarCrop)}></div>`
    : `<div class="av" aria-hidden="true">${nicheIcon(doc.niche)}</div>`;
  const socials = Object.entries(doc.profile.socials ?? {}).map(([k, value]) => {
    const provider = socialProvider(k);
    const label = Object.hasOwn(SOCIAL_LABELS, provider) ? SOCIAL_LABELS[provider]! : k;
    const href = normalizeSocialUrl(k, value);
    if (href) return `<a href="${options.preview?"#preview-readonly":e(href)}" rel="ugc nofollow noopener">${e(label)}</a>`;
    if (provider === "wechat" && isWechatId(value)) return `<span class="social-id">WeChat: ${e(value)}</span>`;
    return "";
  }).filter(Boolean);
  const socialHtml = socials.length ? `<div class="srow">${socials.join("")}</div>` : "";

  const previewTab = options.preview && options.preview!=="device" ? `<aside class="preview-toolbar" id="preview-readonly"><div class="preview-brand"><a href="${e(origin)}" aria-label="Swink Beranda"><img src="${e(origin)}/brand-mark.svg" width="24" height="36" alt=""> <b>swink</b></a><span>Studio preview</span></div><h2>${options.preview==="draft"?"Draf privat · renderer halaman nyata":"Preview renderer nyata · contoh, belum diterbitkan"}</h2><p>Pilih lebar viewport untuk memeriksa layout. Tautan, formulir dan pemutaran media hanya pratinjau.</p>${options.preview==="sample"?`<nav aria-label="Enam niche">${Object.entries({dj:"DJ",dev:"Developer",yt:"YouTube",sm:"TikTok/IG",gm:"Gaming",apartment:"Apartment"}).map(([k,label])=>`<a href="/preview/${k}"${k===doc.niche?' aria-current="page"':''}>${label}</a>`).join("")}<a href="/studio?plan=xrv&amp;niche=${doc.niche}">Coba di Studio</a><a href="/">Beranda</a></nav>`:`<nav><a href="/studio?draft=${e(slug)}">Kembali ke Studio</a></nav>`}<fieldset class="preview-widths"><legend>Simulasi ukuran layar (maksimum, otomatis menyusut pada layar kecil)</legend>${[["auto","Auto"],["280","Flip 280"],["390","Ponsel 390"],["540","Fold/Duo 540"],["768","Tablet 768"],["1024","Tablet 1024"],["desktop","Desktop 1440"]].map(([id,label])=>`<label><input type="radio" name="preview-width" id="pv-${id}"${id==="auto"?" checked":""}> ${label}</label>`).join("")}</fieldset></aside>`:"";
  return `<!doctype html>
<html lang="id" style="${themeStyle}"${classes ? ` class="${classes}"`:""}>
<head>
<meta charset="utf-8">
${options.preview?'<meta name="referrer" content="no-referrer">':""}
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${name} | Swink</title>
<link rel="icon" href="${e(origin)}/swink-cat-icon.svg" type="image/svg+xml">
<meta name="description" content="${metaDesc}">
<link rel="canonical" href="${canonical}">
${!options.preview&&doc.seo?.indexable ? "" : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="profile">
<meta property="og:title" content="${name} | Swink">
<meta property="og:description" content="${metaDesc}">
<meta property="og:url" content="${canonical}">
<style>${PUBLIC_PAGE_CSS}
${DJ_VISUAL_CSS}</style>
<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body${options.preview==="device"?' class="device-preview"':options.preview?' class="render-preview"':""}>
${previewTab}
<div class="page-viewport">
${backgroundHtml}
<main>
  <header class="profile-head">
  ${coverHtml}
  ${avHtml}
  <h1>${name}</h1>
  ${bio ? `<p class="bio">${bio}</p>` : ""}
  ${socialHtml}
  ${profileLinks ? `<div class="profile-links">${readOnly(profileLinks)}</div>` : ""}
  </header>
  <div class="page-sections">${blocksHtml}</div>
  ${options.preview ? "" : `<footer><a href="${e(origin)}/lapor?slug=${e(slug)}">Laporkan halaman</a></footer>`}
</main>
${showWatermark ? `<a class="wm" href="${e(origin)}">✦ <b>swink.my.id</b></a>` : ""}
</div>
${blocksHtml.includes("data-sw-autoplay=") ? `<script>${AUTOPLAY_SCRIPT}</script>` : ""}
${options.preview!=="device"&&blocksHtml.includes("data-sw-countdown=") ? `<script>${COUNTDOWN_SCRIPT}</script>` : ""}
</body>
</html>`;
}
