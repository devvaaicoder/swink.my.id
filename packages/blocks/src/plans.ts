import type { PageDocument } from "./types.js";

export type PlanId = "free" | "xrv" | "xlv";

export interface PlanEntitlements {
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

export interface PlanCheckResult {
  ok: boolean;
  reasons: string[];
}

/**
 * Server-side / edge-side plan enforcement against a validated PageDocument.
 */
export function enforcePlanOnDoc(doc: PageDocument, plan: PlanId): PlanCheckResult {
  const limits = PLAN_ENTITLEMENTS[plan];
  const reasons: string[] = [];

  if (doc.blocks.length > limits.maxSections) {
    reasons.push(`Paket swink.${plan} maksimal ${limits.maxSections} section (dokumen berisi ${doc.blocks.length}).`);
  }
  if (!limits.customCover && doc.profile.coverAssetId) {
    reasons.push(`Sampul atas membutuhkan paket minimal swink.xrv.`);
  }

  return { ok: reasons.length === 0, reasons };
}
