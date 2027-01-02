// A deployment may never enable checkout merely by toggling a boolean.
// Keep the real merchant image in the private R2 bucket, not a static asset
// or source commit. Its operator-approved digest is pinned in configuration.
import { PLAN_PRICES } from "../../../packages/blocks/src/pricing.js";

export const QRIS_IMAGE_KEY = "billing/merchant/qr.png";
export const QRIS_IMAGE_ROUTE = "/api/billing/merchant/qr.png";
interface MerchantEnv {
  ASSETS: R2Bucket;
  QRIS_PAYMENT_ENABLED?: string;
  QRIS_MERCHANT_CONFIG?: string;
}
export async function readyMerchant(env: MerchantEnv) {
  if (env.QRIS_PAYMENT_ENABLED !== "true" || !env.QRIS_MERCHANT_CONFIG) return null;
  try {
    const data = JSON.parse(env.QRIS_MERCHANT_CONFIG) as {merchantName?:unknown;nmid?:unknown;imageSha256?:unknown};
    const {merchantName, nmid, imageSha256} = data;
    if (typeof merchantName !== "string" || merchantName.trim() !== merchantName || merchantName.length < 3 || merchantName.length > 100 || /[<>\x00-\x1f]/.test(merchantName) ||
        typeof nmid !== "string" || !/^ID\d{10,20}$/.test(nmid) ||
        typeof imageSha256 !== "string" || !/^[0-9a-f]{64}$/.test(imageSha256)) return null;
    const object = await env.ASSETS.get(QRIS_IMAGE_KEY);
    if (!object || object.size < 100 || object.size > 64_000) return null;
    const bytes = await new Response(object.body).arrayBuffer();
    if (bytes.byteLength !== object.size || ![137,80,78,71,13,10,26,10].every((n,i)=>new Uint8Array(bytes)[i]===n)) return null;
    const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(n=>n.toString(16).padStart(2,"0")).join("");
    if (digest !== imageSha256) return null;
    return { merchantName, nmid, bytes, prices: PLAN_PRICES };
  } catch { return null; }
}
