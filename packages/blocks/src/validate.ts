import type { Block, Niche, PageDocument } from "./types.js";
import { isTypedAssetId, isWechatId, normalizeSocialUrl, parseHttpsUrl, parseVideoEmbed, socialProvider } from "./urls.js";

import { getTemplate, SURFACES, DJ_SHOWCASE_VARIANTS } from "./templates.js";

const imageId = (v:unknown) => isTypedAssetId(v,"image");
const NICHES = new Set<Niche>(["dj", "dev", "yt", "sm", "gm", "apartment"]);
const LANDING_VARIANTS = new Set(["lp-hero", "lp-faq", "lp-pricing", "lp-testi", "lp-lead"]);
const APARTMENT_DURATIONS = new Set(["3 jam", "6 jam", "9 jam", "12 jam", "24 jam", "harian"]);
const ID_RE = /^[a-z0-9-]{1,32}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const YT_RE = /^[A-Za-z0-9_-]{11}$/;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const only = (v: Obj, keys: string[]) => Object.keys(v).every((k) => keys.includes(k));
const str = (v: unknown, max: number, min = 0): v is string =>
  typeof v === "string" && Array.from(v).length >= min && Array.from(v).length <= max;
const optional = (v: unknown, fn: (value: unknown) => boolean) => v === undefined || fn(v);
const textOpt = (v: unknown, max: number) => optional(v, (a) => str(a, max));
const label = (v: unknown): v is string => str(v, 60, 1);
const bool = (v: unknown) => typeof v === "boolean";
const hex = (v: unknown) => typeof v === "string" && HEX_RE.test(v);
const integer = (v: unknown, min: number, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
const list = (v: unknown, max: number, test: (item: unknown) => boolean, min = 0): boolean =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every(test);
const url = (v: unknown) => typeof v === "string" && v.startsWith("https://") && !!parseHttpsUrl(v);
const date = (v: unknown) => typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(v) && Number.isFinite(Date.parse(v));
const obj = (v: unknown, keys: string[], fn: (item: Obj) => boolean) => isObj(v) && only(v, keys) && fn(v);
const layout = (v: unknown) => v === "list" || v === "grid";
const style = (v: unknown) => obj(v, ["border", "glass", "finish"], (a) =>
  optional(a.finish,x=>typeof x==="string"&&["none","solid","soft","neon","minimal"].includes(x)) && optional(a.glass, bool) && optional(a.border, (b) => obj(b, ["color", "width", "radius"], (c) =>
    optional(c.color, hex) && optional(c.width, (n) => integer(n, 0, 4)) && optional(c.radius, (n) => integer(n, 0, 32)))));

function socials(v: unknown): boolean {
  return isObj(v) && Object.keys(v).length <= 20 && Object.entries(v).every(([k, value]) =>
    /^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(k) && str(value, 500, 1) &&
    (!!normalizeSocialUrl(k, value) || (socialProvider(k) === "wechat" && isWechatId(value))));
}

function block(v: unknown): v is Block {
  if (!isObj(v) || typeof v.id !== "string" || !ID_RE.test(v.id) || !optional(v.style, style)) return false;
  const keys = ["id", "type", "style"];
  const has = (...extra: string[]) => only(v, [...keys, ...extra]);
  switch (v.type) {
    case "links":
      return has("items", "layout", "title") && optional(v.layout, layout) && optional(v.title, label) &&
        list(v.items, 30, (i) => obj(i, ["label", "url", "featured", "rel", "showFrom", "showUntil", "style"], (a) =>
          label(a.label) && url(a.url) && optional(a.featured, bool) && optional(a.rel, (r) => r === "ugc" || r === "sponsored") &&
          optional(a.showFrom, date) && optional(a.showUntil, date) && optional(a.style, style)));
    case "gig-schedule":
      return has("items") && list(v.items, 20, (i) => obj(i, ["title", "startDate", "venue", "city", "ticketUrl"], (a) =>
        label(a.title) && date(a.startDate) && str(a.venue, 80) && str(a.city, 60) && optional(a.ticketUrl, url)));
    case "mixtape":
      return has("items") && list(v.items, 10, (i) => obj(i, ["title", "platform", "url", "minutes"], (a) =>
        label(a.title) && typeof a.platform === "string" && ["soundcloud", "spotify", "youtube", "mixcloud"].includes(a.platform) && url(a.url) &&
        optional(a.minutes, (n) => integer(n, 1))));
    case "repo":
      return has("items") && list(v.items, 10, (i) => obj(i, ["name", "url", "description"], (a) =>
        label(a.name) && url(a.url) && textOpt(a.description, 140)));
    case "code-snippet":
      return has("language", "code") && str(v.language, 20) && str(v.code, 600);
    case "video":
      return has("youtubeId", "url", "autoplay", "title", "aspect") && optional(v.aspect,x=>x==="landscape"||x==="portrait") && optional(v.title, label) && optional(v.autoplay, bool) &&
        ((typeof v.youtubeId === "string" && YT_RE.test(v.youtubeId) && v.url === undefined) ||
         (v.youtubeId === undefined && url(v.url) && !!parseVideoEmbed(v.url)));
    case "live-schedule":
      return has("items") && list(v.items, 14, (i) => obj(i, ["title", "startDate", "platform", "url"], (a) =>
        label(a.title) && date(a.startDate) && typeof a.platform === "string" && ["twitch", "youtube", "tiktok", "kick", "discord"].includes(a.platform) && optional(a.url, url)));
    case "donate":
      return has("label", "method", "url") && label(v.label) && optional(v.method, (m) => m === "qris" || m === "external") && optional(v.url, url);
    case "signup":
      return has("label", "channel") && label(v.label) && (v.channel === "email" || v.channel === "whatsapp");
    case "media-kit":
      return has("contactLabel", "contactUrl", "pdfUrl") && label(v.contactLabel) && url(v.contactUrl) && optional(v.pdfUrl, url);
    case "apartment-catalog":
      return has("title", "subtitle", "banners", "units") && optional(v.title, label) && textOpt(v.subtitle, 155) &&
        optional(v.banners, (b) => list(b, 8, (i) => obj(i, ["title", "desc", "imageUrl", "ctaLabel", "ctaUrl"], (a) =>
          str(a.title, 120, 1) && textOpt(a.desc, 240) && optional(a.imageUrl, url) && optional(a.ctaLabel, label) && optional(a.ctaUrl, url)))) &&
        list(v.units, 30, (i) => obj(i, ["name", "location", "stayType", "capacity", "amenities", "durations", "bookingUrl", "photoAssetIds", "videoAssetId", "pdfAssetId"], (a) =>
          str(a.name, 120, 1) && textOpt(a.location, 120) && (a.stayType === "stay" || a.stayType === "transit") && textOpt(a.capacity, 60) &&
          optional(a.amenities, (z) => list(z, 20, (s) => str(s, 80))) && optional(a.bookingUrl, url) && optional(a.photoAssetIds, (z) => list(z,50,imageId)) && optional(a.videoAssetId,(z)=>isTypedAssetId(z,"video")) && optional(a.pdfAssetId,(z)=>isTypedAssetId(z,"pdf")) &&
          list(a.durations, 6, (d) => obj(d, ["duration", "price", "originalPrice", "promo"], (z) =>
            typeof z.duration === "string" && APARTMENT_DURATIONS.has(z.duration) && integer(z.price, 0) &&
            (z.originalPrice === undefined || integer(z.originalPrice, 0) && z.originalPrice >= (z.price as number)) && textOpt(z.promo, 80)), 1)));
    case "landing":
      return has("variant", "title", "items") && typeof v.variant === "string" && LANDING_VARIANTS.has(v.variant) &&
        optional(v.title, label) && list(v.items, 30, (i) => obj(i, ["title", "desc"], (a) => label(a.title) && textOpt(a.desc, 600)));
    case "photos":
      return has("title", "items") && optional(v.title, label) && list(v.items, 50, (i) => obj(i, ["assetId", "url", "alt"], (a) =>
        textOpt(a.alt, 140) && ((imageId(a.assetId) && a.url === undefined) || (a.assetId === undefined && url(a.url)))), 1);
    case "section":
      return has("title", "items", "layout", "design", "countdownAt") && optional(v.title, label) && optional(v.layout, layout) && optional(v.design,x=>typeof x==="string"&&["bento","editorial","gallery","horizontal","cards","custom","stage-3d","countdown","flowchart","metrics"].includes(x)) &&
        (v.design==="countdown" ? date(v.countdownAt) : v.countdownAt===undefined) &&
        list(v.items, 50, (i) => obj(i, ["title", "desc", "url", "assetId", "imageUrl", "imageMode", "color", "col", "row"], (a) =>
          label(a.title) && textOpt(a.desc, 600) && optional(a.url, url) &&
          optional(a.imageMode,x=>x==="cover"||x==="inline") && (a.imageMode===undefined||a.assetId!==undefined||a.imageUrl!==undefined) && optional(a.color,hex) && optional(a.col,x=>x===2||x===3||x===4||x===6) && optional(a.row,x=>x===1||x===2) && optional(a.assetId, imageId) && optional(a.imageUrl, url) && !(a.assetId !== undefined && a.imageUrl !== undefined)));
    case "media":
      return has("title","items") && optional(v.title,label) && list(v.items,20,i=>obj(i,["kind","assetId","title","posterAssetId"],a=>
        (a.kind==="audio"||a.kind==="video"||a.kind==="pdf") && isTypedAssetId(a.assetId,a.kind) && label(a.title) &&
        (a.posterAssetId===undefined || a.kind==="video" && imageId(a.posterAssetId))),1);
    case "dj-showcase":
      return has("title","variant","logoAssetId","items") && optional(v.title,label) &&
        DJ_SHOWCASE_VARIANTS.some(x=>x===v.variant) && optional(v.logoAssetId,x=>isTypedAssetId(x,"image",true)) &&
        list(v.items,20,i=>obj(i,["title","description","audioAssetId","videoAssetId","pdfAssetId","artworkAssetId","url"],a=>
          label(a.title) && textOpt(a.description,600) && optional(a.audioAssetId,x=>isTypedAssetId(x,"audio")) &&
          optional(a.videoAssetId,x=>isTypedAssetId(x,"video")) && optional(a.pdfAssetId,x=>isTypedAssetId(x,"pdf")) &&
          optional(a.artworkAssetId,imageId) && optional(a.url,url)),1);
    default: return false;
  }
}

/** Schema-aligned, pure runtime validator. Reject unknown fields, unsafe URLs and duplicate block IDs. */
const crop = (v: unknown) => obj(v, ["x", "y", "zoom"], c => Number.isInteger(c.x) && Number(c.x)>=0 && Number(c.x)<=100 && Number.isInteger(c.y) && Number(c.y)>=0 && Number(c.y)<=100 && Number.isInteger(c.zoom) && Number(c.zoom)>=100 && Number(c.zoom)<=240);

export function validatePageDoc(doc: unknown): doc is PageDocument {
  if (!isObj(doc) || !only(doc, ["version", "niche", "profile", "theme", "seo", "blocks"]) || doc.version !== 1 ||
      typeof doc.niche !== "string" || !NICHES.has(doc.niche as Niche)) return false;
  if (!obj(doc.profile, ["name", "bio", "avatarAssetId", "coverAssetId", "avatarCrop", "coverCrop", "socials"], (p) =>
      str(p.name, 40, 1) && textOpt(p.bio, 155) && optional(p.avatarAssetId, imageId) &&
      optional(p.coverAssetId, imageId) && optional(p.avatarCrop, crop) && optional(p.coverCrop, crop) && optional(p.socials, socials))) return false;
  if (!obj(doc.theme, ["preset", "accent", "lite", "backgroundAssetId", "canvas", "font", "template", "surface", "layout", "buttonShape", "sectionShape"], (t) =>
      str(t.preset, 32) && optional(t.template,x=>!!getTemplate(x)) && optional(t.surface,x=>SURFACES.some(s=>s===x)) && optional(t.accent, hex) && optional(t.lite, bool) && optional(t.backgroundAssetId, imageId) &&
      optional(t.layout, x => x==="full" || x==="flow") && optional(t.buttonShape, x=>typeof x==="string" && ["rounded","pill","square"].includes(x)) && optional(t.sectionShape, x=>typeof x==="string" && ["soft","square","round"].includes(x)) &&
      optional(t.canvas, (c) => typeof c === "string" && ["aurora","prism","borealis","sunset","silk"].includes(c)) &&
      optional(t.font, (f) => typeof f === "string" && ["system","mono","serif","rounded"].includes(f)))) return false;
  if (!optional(doc.seo, (s) => obj(s, ["indexable", "metaDescription"], (a) => optional(a.indexable, bool) && textOpt(a.metaDescription, 155)))) return false;
  if (!Array.isArray(doc.blocks) || doc.blocks.length > 40 || !doc.blocks.every(block)) return false;
  if (doc.blocks.some(b => b.type === "dj-showcase" && doc.niche !== "dj" ||
    b.type === "media" && doc.niche !== "dj" && doc.niche !== "apartment" ||
    b.type === "apartment-catalog" && doc.niche !== "apartment" && b.units.some(u => u.photoAssetIds?.length || u.videoAssetId || u.pdfAssetId))) return false;
  return new Set(doc.blocks.map((b) => b.id)).size === doc.blocks.length;
}
