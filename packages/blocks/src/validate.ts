import type { Block, Niche, PageDocument } from "./types.js";

const NICHES = new Set<Niche>(["dj", "dev", "yt", "sm", "gm"]);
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
  for (const b of doc.blocks) {
    if (!isObj(b)) return false;
    if (typeof b.id !== "string" || !ID_RE.test(b.id)) return false;
    if (typeof b.type !== "string" || !BLOCK_TYPES.has(b.type as Block["type"])) return false;
    if (b.type === "video" && (typeof b.youtubeId !== "string" || !YT_RE.test(b.youtubeId))) return false;
    if (b.type === "media-kit" && !isHttpsUrl(b.contactUrl)) return false;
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
