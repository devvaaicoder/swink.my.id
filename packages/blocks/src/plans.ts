import type { BlockStyle, PageDocument, MediaKind, Niche } from "./types.js";
import { isTypedAssetId, parseHttpsUrl } from "./urls.js";

export type PlanId = "free" | "xrv" | "xlv";

export interface PlanEntitlements {
  canPublish: boolean;
  canUsePaidFeatures: boolean;
  canUseAIBuilder: boolean;
  maxPhotos: number;
  mediaBytes: number;
  maxSections: number;
  watermarkRequired: boolean;
  customCover: boolean;
  customBackground: boolean;
  customLayout: boolean;
  customDomain: boolean;
  customFontAndGlass: boolean;
  zeroCodeLandingTier: "none" | "half" | "full";
  maxLandingElements: number;
  maxStagesPerAccount: number;
  dailyAiGuideLimit: number;
}

export const PLAN_ENTITLEMENTS: Record<PlanId, PlanEntitlements> = {
  free: {
    canPublish: true,
    canUsePaidFeatures: false,
    canUseAIBuilder: false,
    maxPhotos: 0,
    mediaBytes: 0,
    maxSections: 3,
    watermarkRequired: true,
    customCover: false,
    customBackground: false,
    customLayout: false,
    customDomain: false,
    customFontAndGlass: false,
    zeroCodeLandingTier: "none",
    maxLandingElements: 0,
    maxStagesPerAccount: 1,
    dailyAiGuideLimit: 5
  },
  xrv: {
    canPublish: true,
    canUsePaidFeatures: true,
    canUseAIBuilder: true,
    maxPhotos: 25,
    mediaBytes: 5000000,
    maxSections: 7,
    watermarkRequired: false,
    customCover: true,
    customBackground: true,
    customLayout: true,
    customDomain: true,
    customFontAndGlass: false,
    zeroCodeLandingTier: "half",
    maxLandingElements: 2,
    maxStagesPerAccount: 1,
    dailyAiGuideLimit: 25
  },
  xlv: {
    canPublish: true,
    canUsePaidFeatures: true,
    canUseAIBuilder: true,
    maxPhotos: 50,
    mediaBytes: 15000000,
    maxSections: 10,
    watermarkRequired: false,
    customCover: true,
    customBackground: true,
    customLayout: true,
    customDomain: true,
    customFontAndGlass: true,
    zeroCodeLandingTier: "full",
    maxLandingElements: 5,
    maxStagesPerAccount: 5,
    dailyAiGuideLimit: 100
  }
};

export function getMediaByteLimit(plan: PlanId, niche: Niche): number {
  return niche === "dj" || niche === "apartment" ? ({free:0,xrv:50000000,xlv:100000000})[plan] : PLAN_ENTITLEMENTS[plan].mediaBytes;
}
export const SOURCE_PHOTO_BYTES = 3000000;
export const SOURCE_VIDEO_BYTES = 100000000;
export interface AssetRef { id:string; kind:MediaKind; pngOnly?:boolean }
import { getTemplate } from "./templates.js";

export interface PlanCheckResult {
  ok: boolean;
  reasons: string[];
}

/**
 * Normalises any inbound plan string to a known entitlement tier.
 * Unknown/missing values fall back to `free` so a bad DB row can never grant
 * paid entitlements.
 */
export function normalizePlan(raw: unknown): PlanId {
  return raw === "xrv" || raw === "xlv" ? raw : "free";
}

/**
 * A paid plan is only honoured while `expiresAt` is in the future.
 * `null`/absent expiry keeps the plan (manual/lifetime grants), `free` never
 * needs an expiry, and an unparseable timestamp is treated as expired.
 */
export function resolveEffectivePlan(raw: unknown, expiresAt: string | null | undefined, now: Date = new Date()): PlanId {
  const plan = normalizePlan(raw);
  if (plan === "free") return "free";
  if (expiresAt === null || expiresAt === undefined || expiresAt === "") return plan;
  // SQLite datetime('now') strings are UTC, regardless of the Worker/self-host timezone.
  const rawDate = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(expiresAt)
    ? expiresAt.replace(" ", "T") + "Z" : expiresAt;
  const at = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(rawDate) ? Date.parse(rawDate) : NaN;
  if (Number.isNaN(at)) return "free";
  return at > now.getTime() ? plan : "free";
}

/** Count every rendered image occurrence, including reused media, not unique object keys. */
export function countPagePhotos(doc: PageDocument): number {
  let count = Number(!!doc.profile.avatarAssetId) + Number(!!doc.profile.coverAssetId) + Number(!!doc.theme.backgroundAssetId);
  for (const b of doc.blocks) {
    if (b.type === "photos") count += b.items.length;
    if (b.type === "section") count += b.items.filter((i) => !!(i.assetId || i.imageUrl)).length;
    if (b.type === "apartment-catalog") count += (b.banners ?? []).filter((i) => !!i.imageUrl).length + b.units.reduce((n,u)=>n+(u.photoAssetIds?.length??0),0);
    if (b.type === "media") count += b.items.filter(i=>!!i.posterAssetId).length;
    if (b.type === "dj-showcase") count += Number(!!b.logoAssetId) + b.items.filter(i=>!!i.artworkAssetId).length;
  }
  return count;
}

/** R2 references for server-side ownership verification. External URLs do not require R2 storage. */
export function collectPageAssetRefs(doc: PageDocument, origins: readonly string[] = [
  "https://swink.my.id", "https://swink-ai.my.id", "https://swink-xrvlv.my.id"
]): AssetRef[] {
  const hosts = origins.map((o) => parseHttpsUrl(o)?.hostname.replace(/\.$/, "")).filter((v): v is string => !!v);
  const refs = new Map<string,AssetRef>();
  const add = (id: string | undefined,kind:MediaKind="image",pngOnly=false) => {
    if (!id) return;
    const key = kind+":"+id;
    const old = refs.get(key);
    refs.set(key,{id,kind,...(pngOnly||old?.pngOnly ? {pngOnly:true}: {})});
  };
  // A direct URL to our own public media is still a local asset reference.
  const addMediaUrl = (value?: string) => {
    const u = parseHttpsUrl(value);
    if (!u || !u.pathname.startsWith("/media/")) return;
    const host = u.hostname.replace(/\.$/, "");
    if (!hosts.some((h) => host === h || host.endsWith("." + h))) return;
    try { const key = decodeURIComponent(u.pathname.slice(7)); if (isTypedAssetId(key,"image")) add(key); }
    catch { /* malformed paths are never fetched by the server */ }
  };
  add(doc.profile.avatarAssetId);
  add(doc.profile.coverAssetId);
  add(doc.theme.backgroundAssetId);
  for (const b of doc.blocks) {
    if (b.type === "photos") for (const item of b.items) { add(item.assetId); addMediaUrl(item.url); }
    if (b.type === "section") for (const item of b.items) { add(item.assetId); addMediaUrl(item.imageUrl); }
    if (b.type === "apartment-catalog") {
      for (const item of b.banners ?? []) addMediaUrl(item.imageUrl);
      for (const unit of b.units) {
        for (const id of unit.photoAssetIds??[]) add(id);
        add(unit.videoAssetId,"video"); add(unit.pdfAssetId,"pdf");
      }
    }
    if (b.type === "media") for (const item of b.items) {add(item.assetId,item.kind);add(item.posterAssetId);}
    if (b.type === "dj-showcase") {
      add(b.logoAssetId,"image",true);
      for (const item of b.items) {add(item.audioAssetId,"audio");add(item.videoAssetId,"video");add(item.pdfAssetId,"pdf");add(item.artworkAssetId);}
    }
  }
  return [...refs.values()];
}
export function collectPageAssetIds(doc: PageDocument, origins?: readonly string[]):string[] {
  return [...new Set(collectPageAssetRefs(doc,origins).map(r=>r.id))];
}

function hasXLVStyle(style?: BlockStyle): boolean {
  return style?.finish !== undefined || style?.glass !== undefined || style?.border?.radius !== undefined;
}

/** Publish authorization, never a prerequisite for rendering built-in demos or historical public pages. */
export function enforcePlanOnDoc(doc: PageDocument, plan: PlanId): PlanCheckResult {
  const limits = PLAN_ENTITLEMENTS[plan];
  const reasons: string[] = [];

  if (!limits.canPublish) {
    reasons.push("Swink.free hanya untuk pratinjau; pilih paket berbayar untuk menerbitkan.");
  }
  if (doc.blocks.length > limits.maxSections) {
    reasons.push(`Paket swink.${plan} maksimal ${limits.maxSections} section (dokumen berisi ${doc.blocks.length}).`);
  }
  if (!limits.customCover && doc.profile.coverAssetId) {
    reasons.push(`Sampul atas membutuhkan paket minimal swink.xrv.`);
  }

  if (countPagePhotos(doc) > limits.maxPhotos) {
    reasons.push(`Paket swink.${plan} maksimal ${limits.maxPhotos} foto pada satu halaman.`);
  }
  const template = getTemplate(doc.theme.template);
  if (template?.niche && template.niche !== doc.niche) reasons.push("Template khusus niche tidak sesuai halaman.");
  if (template && (template.plan === "free" ? plan !== "free" : plan === "free" || template.plan === "xlv" && plan !== "xlv")) reasons.push("Template ini tersedia hanya pada paket yang sesuai.");
  if (plan === "free") {
    const t = doc.theme;
    const allowedSurfaces: Record<string, string> = {"free-portrait":"pastel","free-stack":"matte","free-grid":"abstract"};
    const allowedDesigns = ["bento","editorial","gallery","horizontal","cards"];
    if (!template || template.plan !== "free" || t.layout !== "full" ||
        (t.surface !== undefined && t.surface !== allowedSurfaces[template.id]) ||
        t.backgroundAssetId || t.canvas || t.font || t.buttonShape || t.sectionShape ||
        doc.profile.avatarCrop || doc.profile.coverCrop ||
        doc.blocks[0]?.type !== "links" ||
        doc.blocks.slice(1).some(b => b.type !== "section" ||
          (b.design !== undefined && !allowedDesigns.includes(b.design)) ||
          b.countdownAt !== undefined || b.items.some(i => i.assetId || i.imageUrl || i.imageMode || i.col !== undefined || i.row !== undefined))) {
      reasons.push("Free: pilih template Free, tautan dan section dasar saja (maksimal 3 layar, tanpa media atau fitur premium).");
    }
  }
  if (doc.blocks.some(b=> b.type==="dj-showcase" && doc.niche!=="dj" || b.type==="media" && doc.niche!=="dj" && doc.niche!=="apartment")) reasons.push("Media lokal lanjutan hanya untuk niche DJ dan Apartment.");
  const landing = doc.blocks.filter((b) => b.type === "landing");
  if (landing.length > limits.maxLandingElements) {
    reasons.push(`Paket swink.${plan} maksimal ${limits.maxLandingElements} blok landing page.`);
  }
  if (plan !== "xlv" && landing.some((b) => b.variant !== "lp-hero" && b.variant !== "lp-faq")) {
    reasons.push("Tabel harga, testimoni, dan formulir lead membutuhkan swink.xlv.");
  }
  if (!limits.customFontAndGlass && (doc.theme.font !== undefined || doc.blocks.some((b) => hasXLVStyle(b.style) ||
      (b.type === "links" && b.items.some((i) => hasXLVStyle(i.style)))))) {
    reasons.push("Kustom radius dan kaca membutuhkan swink.xlv.");
  }
  return { ok: reasons.length === 0, reasons };
}
