import type { Block, Niche, PageDocument } from "./types.js";

const NICHES = new Set<Niche>(["dj", "dev", "yt", "sm", "gm", "apartment"]);
const BLOCK_TYPES = new Set<Block["type"]>([
  "links",
  "gig-schedule",
  "mixtape",
  "repo",
  "code-snippet",
  "video",
  "live-schedule",
  "donate",
  "signup",
  "media-kit",
  "apartment-catalog",
  "landing"
]);
const LANDING_VARIANTS = new Set(["lp-hero", "lp-faq", "lp-pricing", "lp-testi", "lp-lead"]);
const ID_RE = /^[a-z0-9-]{1,32}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const YT_RE = /^[A-Za-z0-9_-]{11}$/;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isHttpsUrl = (v: unknown): v is string =>
  typeof v === "string" && v.startsWith("https://") && v.length <= 500;

const APARTMENT_DURATIONS = new Set(["3 jam", "6 jam", "9 jam", "12 jam", "24 jam", "harian"]);
const isOptionalText = (v: unknown, max: number): boolean =>
  v === undefined || (typeof v === "string" && v.length <= max);

/**
 * Pure runtime validator compatible with Cloudflare Workers (no eval/new Function).
 * Mirrors packages/blocks/page.schema.json for edge render safety.
 */
export function validatePageDoc(doc: unknown): doc is PageDocument {
  if (!isObj(doc)) return false;
  if (doc.version !== 1) return false;
  if (typeof doc.niche !== "string" || !NICHES.has(doc.niche as Niche)) return false;

  if (!isObj(doc.profile)) return false;
  if (typeof doc.profile.name !== "string" || doc.profile.name.length < 1 || doc.profile.name.length > 40) return false;
  if (doc.profile.bio !== undefined && (typeof doc.profile.bio !== "string" || doc.profile.bio.length > 155)) return false;

  if (!isObj(doc.theme)) return false;
  if (typeof doc.theme.preset !== "string" || doc.theme.preset.length > 32) return false;
  if (doc.theme.accent !== undefined && (typeof doc.theme.accent !== "string" || !HEX_RE.test(doc.theme.accent))) return false;

  if (!Array.isArray(doc.blocks) || doc.blocks.length > 40) return false;
  const blockIds = new Set<string>();
  for (const b of doc.blocks) {
    if (!isObj(b)) return false;
    if (typeof b.id !== "string" || !ID_RE.test(b.id) || blockIds.has(b.id)) return false;
    blockIds.add(b.id);
    if (typeof b.type !== "string" || !BLOCK_TYPES.has(b.type as Block["type"])) return false;
    if (b.type === "video" && (typeof b.youtubeId !== "string" || !YT_RE.test(b.youtubeId))) return false;
    if (b.type === "media-kit" && !isHttpsUrl(b.contactUrl)) return false;
    if (b.type === "apartment-catalog") {
      if (!Array.isArray(b.units) || b.units.length > 30) return false;
      if (b.banners !== undefined && (!Array.isArray(b.banners) || b.banners.length > 8)) return false;
      for (const banner of b.banners ?? []) {
        if (!isObj(banner) || typeof banner.title !== "string" || banner.title.length < 1 || banner.title.length > 120) return false;
        if (!isOptionalText(banner.desc, 240) || !isOptionalText(banner.imageUrl, 500) || !isOptionalText(banner.ctaLabel, 60)) return false;
        if (banner.imageUrl !== undefined && !isHttpsUrl(banner.imageUrl)) return false;
        if (banner.ctaUrl !== undefined && !isHttpsUrl(banner.ctaUrl)) return false;
      }
      for (const unit of b.units) {
        if (!isObj(unit) || typeof unit.name !== "string" || unit.name.length < 1 || unit.name.length > 120 || !["stay", "transit"].includes(String(unit.stayType))) return false;
        if (!isOptionalText(unit.location, 120) || !isOptionalText(unit.capacity, 60)) return false;
        if (unit.amenities !== undefined && (!Array.isArray(unit.amenities) || unit.amenities.length > 20 || unit.amenities.some((x) => typeof x !== "string" || x.length > 80))) return false;
        if (!Array.isArray(unit.durations) || unit.durations.length === 0 || unit.durations.length > 6) return false;
        for (const duration of unit.durations) {
          if (!isObj(duration) || typeof duration.duration !== "string" || !APARTMENT_DURATIONS.has(duration.duration) || typeof duration.price !== "number" || !Number.isSafeInteger(duration.price) || duration.price < 0) return false;
          if (duration.originalPrice !== undefined && (typeof duration.originalPrice !== "number" || !Number.isSafeInteger(duration.originalPrice) || duration.originalPrice < duration.price)) return false;
          if (!isOptionalText(duration.promo, 80)) return false;
        }
        if (unit.bookingUrl !== undefined && !isHttpsUrl(unit.bookingUrl)) return false;
      }
    }
    if (b.type === "landing") {
      if (typeof b.variant !== "string" || !LANDING_VARIANTS.has(b.variant) || !Array.isArray(b.items)) return false;
      for (const item of b.items) {
        if (!isObj(item) || typeof item.title !== "string") return false;
      }
    }
    if (b.type === "links") {
      if (!Array.isArray(b.items)) return false;
      for (const item of b.items) {
        if (!isObj(item) || typeof item.label !== "string" || !isHttpsUrl(item.url)) return false;
      }
    }
  }
  return true;
}
