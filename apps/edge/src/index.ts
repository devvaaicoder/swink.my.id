import { checkedBody, extendedNiche, globalBudget, parseRange, streamFormat, STREAM_IMAGE_MAX_BYTES, STREAM_KEY, STREAM_MAX_BYTES, validNiche } from "./stream-media.js";
import { handleCreatorDraft, handleDraftImage } from "./drafts.js";
import { reapExpiredPlans } from "./plan-sweep.js";
import { QRIS_IMAGE_ROUTE, readyMerchant } from "./billing-merchant.js";
import { createPayment, listOwnPayments, paymentStatus, receipt } from "./payments.js";
import { handleDev } from "./dev-console.js";
import { cacheKeyUrl, purgePageCache, renderVersion } from "./page-cache.js";
import {
  AUTOPLAY_SCRIPT_HASH, COUNTDOWN_SCRIPT_HASH,
  enforcePlanOnDoc,
  collectPageAssetIds,
  collectPageAssetRefs,
  getMediaByteLimit,
  PLAN_ENTITLEMENTS,
  renderPublicPage,
  resolveEffectivePlan,
  validatePageDoc,
  type Niche,
  type PlanId
} from "../../../packages/blocks/src/index.js";

export interface Env {
  DB: D1Database;
  ASSETS: R2Bucket;
  STATIC_ASSETS?: Fetcher;
  API_URL: string;
  PUBLIC_ORIGIN: string;
  AI_ORIGIN?: string;
  PRO_ORIGIN?: string;
  INTERNAL_SECRET?: string;
  DEV_ACCESS_KEY?: string;
  DEV_ALLOW_IPS?: string;
  MEDIA_STREAM_ENABLED?: string;
  MEDIA_GLOBAL_BYTES?: string;
  QRIS_PAYMENT_ENABLED?: string;
  QRIS_MERCHANT_CONFIG?: string;
  DRAFTS_ENABLED?: string;
  FREE_EDITOR_ENABLED?: string;
}

const RESERVED = new Set([
  "admin", "api", "www", "app", "login", "swink", "support", "studio", "daftar",
  "masuk", "pengaturan", "template", "fitur", "artikel", "harga", "bayar", "panduan",
  "dashboard", "media", "preview", "privasi", "ketentuan", "lapor", "blog", "sitemap", "robots", "cname", "health", "dev", "contoh"
]);
const SHARD_SIZE = 10000;
const SLUG = /^[a-z0-9-]{3,24}$/;
const HOSTED_LABEL = /^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/;
const HOST_RE = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.[a-z0-9-]{1,63})+$/;

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    const host = url.hostname.toLowerCase();
    const rootHost = new URL(env.PUBLIC_ORIGIN).hostname.toLowerCase();
    const aiHost = env.AI_ORIGIN ? new URL(env.AI_ORIGIN).hostname.toLowerCase() : "swink-ai.my.id";
    const proHost = env.PRO_ORIGIN ? new URL(env.PRO_ORIGIN).hostname.toLowerCase() : "swink-xrvlv.my.id";

    // Support Domain 1: swink-ai.my.id -> dedicated AI Guide API route
    if (host === aiHost) {
      return proxyToApi(`${env.API_URL}/ai${path === "/" ? "" : path}${url.search}`, req);
    }

    // Support Domain 2: swink-xrvlv.my.id -> Pro (xrv/xlv) creator stage route
    if (host === proHost) {
      if (req.method !== "GET" && req.method !== "HEAD")
        return withSecurityHeaders(Response.json({error:"canonical_origin_required"},{status:403}));
      const proSlug = path.slice(1).toLowerCase();
      if (SLUG.test(proSlug) && !RESERVED.has(proSlug)) return withSecurityHeaders(await creatorPage(proSlug, req, env, ctx));
      return Response.redirect(`${env.PUBLIC_ORIGIN}/harga`, 302);
    }

    // The wildcard DNS route is public-only. Do not expose account, operator,
    // billing or signed internal endpoints on creator/custom hostnames.
    // The rendered public page uses canonical absolute URLs for lead forms.
    if (host !== rootHost) {
      if (req.method !== "GET" && req.method !== "HEAD")
        return withSecurityHeaders(Response.json({error:"canonical_origin_required"},{status:403}));
      if (host === `www.${rootHost}`) {
        const canonical = new URL(env.PUBLIC_ORIGIN);
        canonical.pathname = path;
        canonical.search = url.search;
        return Response.redirect(canonical.toString(),301);
      }
      if (host.endsWith(`.${rootHost}`)) {
        const sub = host.slice(0, -(rootHost.length + 1));
        // The wildcard DNS certificate covers a single, DNS-safe creator label.
        // Serve the same validated public document while keeping the branded
        // hostname in the browser. No sibling-origin account or API route.
        if (path !== "/" || !HOSTED_LABEL.test(sub) || RESERVED.has(sub))
          return withSecurityHeaders(new Response("Halaman tidak ditemukan",{status:404}));
        return withSecurityHeaders(await creatorPage(sub,req,env,ctx));
      }
      if (path !== "/") return withSecurityHeaders(new Response("Halaman tidak ditemukan",{status:404}));
      return withSecurityHeaders(await customDomainPage(host,req,env,ctx));
    }

    // --- Developer console (/dev): network allowlist + role + operator key ---
    if (path === "/dev" || path.startsWith("/dev/")) {
      const devRes = await handleDev(path, url, req, env);
      if (devRes) return devRes;
    }

    // --- Internal HMAC-signed API endpoints (called by Elixir swink-api) ---
    if (path.startsWith("/internal/")) {
      return handleInternalRoute(path, url, req, env, ctx);
    }

    if (host === rootHost && req.method === "GET" && path === "/api/billing/capabilities") {
      const merchant = await readyMerchant(env);
      return withSecurityHeaders(Response.json(merchant ? {paymentEnabled:true, merchant:{merchantName:merchant.merchantName,nmid:merchant.nmid,imageUrl:QRIS_IMAGE_ROUTE},prices:merchant.prices} : {paymentEnabled:false}, { headers: { "cache-control": "no-store" } }));
    }

    if (host === rootHost && ["GET","HEAD"].includes(req.method) && path === QRIS_IMAGE_ROUTE) {
      const merchant = await readyMerchant(env);
      const headers = {"cache-control":"private, no-store","content-type":"image/png"};
      return withSecurityHeaders(merchant ? new Response(req.method==="HEAD"?null:merchant.bytes,{headers}) : new Response(null,{status:404,headers:{"cache-control":"no-store"}}));
    }

    // Checkout and proof writes fail closed together; sibling creator origins
    // cannot initiate billing with the canonical site's session.
    if ((path === "/api/billing/checkout" || path === "/api/payments") && req.method === "POST") {
      const origin = req.headers.get("origin");
      if (host !== rootHost || (origin && origin !== new URL(env.PUBLIC_ORIGIN).origin)) return withSecurityHeaders(Response.json({ok:false,error:"cross_origin_payment"},{status:403,headers:{"cache-control":"no-store"}}));
      if (!await readyMerchant(env)) return withSecurityHeaders(Response.json({ok:false,error:"payment_not_available"},{status:503,headers:{"cache-control":"no-store"}}));
    }
    // Static-QRIS payment workflow: proof is mandatory; activation waits for review.
    if (req.method === "POST" && path === "/api/payments") {
      // The order is bound to the same verified Google account as the editor,
      // never to a browser-supplied email alone.
      const identity = await sessionIdentity(req, env);
      const user = identity ? await resolveUser(env, identity.email, identity.googleSub, true) : null;
      if (!user) return withSecurityHeaders(Response.json({ ok: false, error: "login_required" }, { status: 401 }));
      if (user.role === "developer") return withSecurityHeaders(Response.json({ok:false,error:"developer_lifetime_plan"},{status:409}));
      return withSecurityHeaders(await createPayment(req, env, user));
    }
    const paymentMatch = path.match(/^\/api\/payments\/([A-Za-z0-9_]+)$/);
    const receiptMatch = path.match(/^\/api\/payments\/([A-Za-z0-9_]+)\/receipt$/);
    // Payment history remains accessible after checkout is turned off.
    // Never grant access based on a bearer token in a URL or an email claim.
    if (req.method === "GET" && (path === "/api/payments" || paymentMatch || receiptMatch)) {
      if (host !== rootHost) return withSecurityHeaders(Response.json({ok:false,error:"payment_not_found"},{status:404,headers:{"cache-control":"no-store"}}));
      const identity = await sessionIdentity(req, env);
      const user = identity ? await resolveUser(env, identity.email, identity.googleSub) : null;
      if (!user) return withSecurityHeaders(Response.json({ok:false,error:"login_required"},{status:401,headers:{"cache-control":"no-store"}}));
      if (receiptMatch) return withSecurityHeaders(await receipt(receiptMatch[1]!, env, user));
      if (paymentMatch) return withSecurityHeaders(await paymentStatus(paymentMatch[1]!, env, user));
      return withSecurityHeaders(await listOwnPayments(env, user));
    }

    if (host === rootHost && req.method === "GET" && path === "/api/media/capabilities") {
      return Response.json({ streamEnabled: env.MEDIA_STREAM_ENABLED === "true" && globalBudget(env.MEDIA_GLOBAL_BYTES) !== null },{headers:{"cache-control":"no-store"}});
    }
    if (host === rootHost && req.method === "POST" && path === "/api/media/photo") {
      const foreign=req.headers.get("origin");
      if(foreign && foreign!==new URL(env.PUBLIC_ORIGIN).origin)return withSecurityHeaders(Response.json({error:"cross_origin_upload"},{status:403}));
      const identity=await sessionIdentity(req,env);
      if(!identity)return withSecurityHeaders(Response.json({error:"login_required"},{status:401}));
      const size=req.headers.get("content-length");
      if(size && (!/^\d+$/.test(size)||Number(size)>1_700_000))return withSecurityHeaders(Response.json({error:"file_too_large"},{status:413}));
      let input:unknown;
      try {
        if(!req.body)throw Error("empty_body");
        const reader=req.body.getReader(),decoder=new TextDecoder();let bytes=0,raw="";
        try {for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1_700_000){await reader.cancel();return withSecurityHeaders(Response.json({error:"file_too_large"},{status:413}));}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();} finally{reader.releaseLock();}
        input=JSON.parse(raw);
      } catch {return withSecurityHeaders(Response.json({error:"invalid_json"},{status:400}));}
      if(!input||typeof input!=="object"||!("niche" in input)||typeof input.niche!=="string"||!validNiche(input.niche))return withSecurityHeaders(Response.json({error:"invalid_media_scope"},{status:400}));
      return withSecurityHeaders(await handleInternalMediaUpload(JSON.stringify({...input,email:identity.email,googleSub:identity.googleSub}),env));
    }
    if (host === rootHost && req.method === "POST" && path === "/api/media/stream") {
      if (req.headers.get("origin") && req.headers.get("origin") !== new URL(env.PUBLIC_ORIGIN).origin)
        return Response.json({error:"cross_origin_upload"},{status:403});
      return withSecurityHeaders(await handleStreamUpload(req,url,env));
    }
    if(host === rootHost && path === "/api/drafts/_capabilities" && req.method==="GET")
      return Response.json({enabled:env.DRAFTS_ENABLED==="true",freeEditorEnabled:env.FREE_EDITOR_ENABLED==="true"},{headers:{"cache-control":"no-store"}});
    if(host===rootHost && path==="/api/drafts/_image" && req.method==="GET"){
      const identity=await sessionIdentity(req,env);
      const user=identity?await resolveUser(env,identity.email,identity.googleSub):null;
      return withSecurityHeaders(await handleDraftImage(url,env,user));
    }
    const draftMatch = path.match(/^\/api\/drafts\/([a-z0-9-]{3,24})(?:\/preview)?$/);
    const availabilityMatch = path.match(/^\/api\/slugs\/([a-z0-9-]{3,24})\/availability$/);
    if(host===rootHost && (path==="/api/drafts" || path.startsWith("/api/drafts/") || path.startsWith("/api/slugs/"))){
      if(path!=="/api/drafts" && !draftMatch && !availabilityMatch)return Response.json({error:"invalid_slug_or_route"},{status:400,headers:{"cache-control":"no-store"}});
      const foreign=req.headers.get("origin");
      if(foreign && foreign!==new URL(env.PUBLIC_ORIGIN).origin)return Response.json({error:"cross_origin_request"},{status:403,headers:{"cache-control":"no-store"}});
      const identity=await sessionIdentity(req,env);
      const user=identity?await resolveUser(env,identity.email,identity.googleSub):null;
      return withSecurityHeaders(await handleCreatorDraft(req,url,env,user,draftMatch?.[1]||availabilityMatch?.[1]||null,s=>RESERVED.has(s)));
    }
    // Public R2 media serving: GET /media/{key}
    if (["GET","HEAD"].includes(req.method) && path.startsWith("/media/")) {
      // All first-party media paths are served on the canonical root only.
      // Arbitrary custom-host URLs must not bypass same-account references.
      if (host !== rootHost) return new Response("Not found",{status:404});
      return handleMediaGet(path.slice("/media/".length), req, env);
    }

    // Public fan/lead capture: POST /api/fans/:slug
    const fanMatch = path.match(/^\/api\/fans\/([a-z0-9-]{3,24})$/);
    if (req.method === "POST" && fanMatch) {
      return withSecurityHeaders(await handleFanCapture(fanMatch[1]!, req, env));
    }

    if (path === "/health") return withSecurityHeaders(await proxyToApi(`${env.API_URL}/health${url.search}`,req));
    if (path === "/robots.txt") {
      return text(
        `User-agent: *\nAllow: /\nDisallow: /daftar\nDisallow: /studio\nDisallow: /dashboard\nDisallow: /lapor\n\n# AI crawlers may index public marketing and creator pages.\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Amazonbot\nAllow: /\n\nSitemap: ${env.PUBLIC_ORIGIN}/sitemap.xml\n`,
        "text/plain"
      );
    }
    if (path === "/sitemap.xml") return sitemapIndex(env);
    const shard = path.match(/^\/sitemap-kreator-(\d+)\.xml$/);
    if (shard) return sitemapShard(env, Number(shard[1]));

    // Privacy-first aggregate click counter (zero IP/PII stored)
    const clickMatch = path.match(/^\/r\/([a-z0-9-]{3,24})\/([a-z0-9_-]{1,32})$/);
    if (req.method === "POST" && clickMatch) {
      return withSecurityHeaders(await handleTrackClick(clickMatch[1]!, clickMatch[2]!, env));
    }

    // 7-day aggregate click analytics for Studio
    const statsMatch = path.match(/^\/api\/stats\/([a-z0-9-]{3,24})$/);
    if (req.method === "GET" && statsMatch) {
      const identity = await sessionIdentity(req,env);
      const user = identity ? await resolveUser(env,identity.email,identity.googleSub) : null;
      if (!user) return withSecurityHeaders(Response.json({error:"login_required"},{status:401}));
      if (!PLAN_ENTITLEMENTS[user.plan].canUsePaidFeatures) return withSecurityHeaders(paidRequired());
      return withSecurityHeaders(await handlePageStats(statsMatch[1]!, env, user));
    }

    // Domain Path 1A: Hosted canonical path (swink.my.id/{slug})
    const slug = path.slice(1).toLowerCase();
    if (SLUG.test(slug) && !RESERVED.has(slug)) return withSecurityHeaders(await creatorPage(slug, req, env, ctx));

    // Serve static marketing, Studio, Dashboard, guide, and preview assets from Workers Static Assets
    if (env.STATIC_ASSETS && !path.startsWith("/api/") && !path.startsWith("/auth/") && !path.startsWith("/ai")) {
      const staticRes = await env.STATIC_ASSETS.fetch(req);
      if (staticRes.status !== 404) {
        const safe = withSecurityHeaders(staticRes);
        // Only the six immutable, synthetic demo frames may be embedded by Swink.
        if (host === rootHost && /^\/preview\/(dj|dev|yt|sm|gm|apartment)\/device(?:\/)?$/.test(path) && staticRes.ok) {
          const headers = new Headers(safe.headers);
          headers.set("x-frame-options","SAMEORIGIN");
          headers.set("content-security-policy","default-src 'none'; style-src 'unsafe-inline'; img-src https:; font-src 'self'; frame-ancestors 'self'; form-action 'none'; base-uri 'none'");
          return new Response(safe.body,{status:safe.status,headers});
        }
        return safe;
      }
    }

    return proxyToApi(`${env.API_URL}${path}${url.search}`, req);
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(fetch(`${env.API_URL}/health`).catch(() => undefined));
    ctx.waitUntil(sitemapIndex(env));
    // D1 is the source of truth for plan state: downgrade anything past its
    // expiry so dashboards, publishing and rendering all agree.
    ctx.waitUntil(reapExpiredPlans(env).catch(() => undefined));
  },
};

async function verifyHmac(secret: string, ts: string, body: string, sigHex: string): Promise<boolean> {
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(ts));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ts}.${body}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const given = sigHex.toLowerCase();
  if (expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

async function handleInternalRoute(path: string, url: URL, req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!env.INTERNAL_SECRET) return Response.json({ error: "not_configured" }, { status: 503 });
  const body = req.method === "GET" || req.method === "DELETE" ? url.search : await req.text();
  if (body.length > 1_900_000) return Response.json({error:"payload_too_large"},{status:413});
  const ts = req.headers.get("x-swink-ts") || "";
  const sig = req.headers.get("x-swink-sig") || "";
  if (!(await verifyHmac(env.INTERNAL_SECRET, ts, `${req.method} ${path}\n${body}`, sig))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const pubMatch = path.match(/^\/internal\/pages\/([a-z0-9-]{3,24})\/publish$/);
  if (req.method === "POST" && pubMatch) return handleInternalPublish(pubMatch[1]!, body, env, ctx);

  const delMatch = path.match(/^\/internal\/pages\/([a-z0-9-]{3,24})$/);
  if (req.method === "DELETE" && delMatch) return handleInternalDelete(delMatch[1]!, url.searchParams.get("email") || "", url.searchParams.get("googleSub") || "", env, ctx);

  if (req.method === "POST" && path === "/internal/account") return handleInternalAccount(body, env);
  if (req.method === "POST" && path === "/internal/ai/reserve") return reserveAiCall(body, env);
  if (req.method === "POST" && path === "/internal/media/upload") return handleInternalMediaUpload(body, env);
  if (req.method === "POST" && path === "/internal/media/remove") return handleInternalMediaRemove(body, env);
  if (req.method === "GET" && path === "/internal/dashboard") return handleInternalDashboard(url.searchParams.get("email") || "", url.searchParams.get("googleSub") || "", env);

  const fansMatch = path.match(/^\/internal\/fans\/([a-z0-9-]{3,24})$/);
  if (req.method === "GET" && fansMatch) return handleInternalFans(fansMatch[1]!, url.searchParams.get("email") || "", url.searchParams.get("googleSub") || "", env);

  if (req.method === "POST" && path === "/internal/domains/verify") return handleInternalDomainVerify(body, env);
  if (path === "/internal/billing/upgrade") return Response.json({ ok: false, error: "manual_payment_required" }, { status: 403 });

  return Response.json({ error: "not_found" }, { status: 404 });
}

async function reserveAiCall(body: string, env: Env): Promise<Response> {
  let p: {email?: string; googleSub?: string};
  try { p = JSON.parse(body); } catch { return Response.json({allowed:false}, {status:400}); }
  if (typeof p?.email !== "string" || typeof p?.googleSub !== "string") return Response.json({allowed:false}, {status:400});
  const user = await resolveUser(env,p.email,p.googleSub);
  if (!user || !PLAN_ENTITLEMENTS[user.plan].canUseAIBuilder) return Response.json({allowed:false}, {status:403});
  // Single SQL statement: max 3 calls/user/day, 30 across the project/day.
  // A timeout/provider error consumes the reservation too; never retry paid calls.
  const op = await env.DB.prepare(`INSERT INTO ai_request_budget(day,user_id,calls)
    SELECT date('now'),?,1 WHERE
      COALESCE((SELECT SUM(calls) FROM ai_request_budget WHERE day=date('now')),0)<30
    ON CONFLICT(day,user_id) DO UPDATE SET calls=calls+1 WHERE calls<3`).bind(user.id).run();
  return Response.json({allowed:op.meta.changes===1});
}

interface Creator { id: number; email: string; googleSub: string; plan: PlanId; planExpiresAt: string | null; role: string }
const ACTIVE_SUBSCRIPTION = "(plan_expires_at IS NULL OR plan_expires_at = '' OR julianday(plan_expires_at) > julianday('now'))";
const MEDIA_KEY = /^[a-z0-9-]{3,24}\/(?:avatar|cover|tile|background)-[a-z0-9]{1,32}\.(?:webp|png|jpg)$/;
const LEGACY_MEDIA_KEY = /^[a-z0-9-]{1,24}\/[a-z0-9-]{1,40}\.(?:webp|png|jpg)$/;
const MEDIA_KINDS = new Set(["avatar", "cover", "tile", "background"]);

function decodeBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new Error("invalid_base64url");
  const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(text.length / 4) * 4, "="));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

/** Same signed cookie as the API. Plan claims never grant capabilities. */
async function sessionIdentity(req: Request, env: Env): Promise<{email: string; googleSub: string} | null> {
  if (!env.INTERNAL_SECRET) return null;
  try {
    const token = (req.headers.get("cookie") || "").split(";").map(c => c.trim()).find(c => c.startsWith("swink_session="))?.slice(14) || "";
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, signature] = parts as [string, string];
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.INTERNAL_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", key, decodeBase64Url(signature), new TextEncoder().encode(payload)))) return null;
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload)));
    if (claims.email_verified !== true || !Number.isInteger(claims.exp) || claims.exp <= Date.now()/1000 || typeof claims.email !== "string" || typeof claims.sub !== "string") return null;
    return { email: claims.email, googleSub: claims.sub };
  } catch { return null; }
}

/**
 * Only verified Google identities may resolve accounts. A previously manual
 * account can be linked once to its verified email. Never trust client plan,
 * user id or mutable signed session plan claims. Preserve lifetime grants.
 */
async function resolveUser(env: Env, email: unknown, googleSub: unknown, register = false): Promise<Creator | null> {
  if (typeof email !== "string" || typeof googleSub !== "string") return null;
  const cleanEmail = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || cleanEmail.length > 160 || !/^[A-Za-z0-9_-]{1,128}$/.test(googleSub)) return null;
  type Row = { id: number; email: string; plan: string; plan_expires_at: string | null; google_sub: string; status: string; role: string };
  const lookup = () => env.DB.prepare("SELECT id,email,plan,plan_expires_at,google_sub,status,role FROM users WHERE email=? AND google_sub=?").bind(cleanEmail,googleSub).first<Row>();
  let row = await lookup();
  if (!row && register) {
    await env.DB.prepare("INSERT OR IGNORE INTO users (email, google_sub, plan) VALUES (?, ?, 'free')").bind(cleanEmail, googleSub).run();
    await env.DB.prepare("UPDATE users SET google_sub=? WHERE email=? AND google_sub IS NULL AND status='active' AND NOT EXISTS(SELECT 1 FROM users WHERE google_sub=?)")
      .bind(googleSub, cleanEmail, googleSub).run();
    row = await lookup();
  }
  if (!row || row.status !== "active") return null;
  return { id: row.id, email: row.email, googleSub, plan: resolveEffectivePlan(row.plan, row.plan_expires_at), planExpiresAt: row.plan_expires_at, role: row.role };
}
function paidRequired() { return Response.json({ ok: false, error: "plan_required" }, { status: 403 }); }
async function handleInternalAccount(body: string, env: Env): Promise<Response> {
  let p: {email?: string; googleSub?: string};
  try { p = JSON.parse(body); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  if (!p || typeof p !== "object") return Response.json({ error: "invalid_json" }, { status: 400 });
  const user = await resolveUser(env, p.email, p.googleSub, true);
  if (!user) return Response.json({ ok: false, error: "account_not_verified" }, { status: 403 });
  return Response.json({ ok: true, user: { email: user.email, sub: user.googleSub, plan: user.plan, plan_expires_at: user.planExpiresAt, role: user.role } });
}

/** Legacy uploads have no trustworthy owner ledger. Only preserve an old
 * reference on its original owned page; new files must have quota metadata.
 */
function oldReferences(json: string | undefined, env: Env): Set<string> {
  try { const doc = JSON.parse(json || "null"); return validatePageDoc(doc) ? new Set(collectPageAssetIds(doc, [env.PUBLIC_ORIGIN])) : new Set(); }
  catch { return new Set(); }
}
async function handleInternalPublish(slug: string, body: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (RESERVED.has(slug)) return Response.json({ error: "reserved_slug" }, { status: 400 });
  let payload: { email?: string; googleSub?: string; doc?: unknown };
  try { payload = JSON.parse(body); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  if (!payload || !validatePageDoc(payload.doc)) return Response.json({ error: "invalid_page_doc" }, { status: 422 });
  const user = await resolveUser(env, payload.email, payload.googleSub, true);
  if (!user) return Response.json({ error: "missing_user" }, { status: 401 });
  if (!PLAN_ENTITLEMENTS[user.plan].canPublish || (user.plan === "free" && env.FREE_EDITOR_ENABLED !== "true")) return paidRequired();
  const plan = user.plan;
  const planCheck = enforcePlanOnDoc(payload.doc, plan);
  if (!planCheck.ok) return Response.json({ error: "plan_limit_exceeded", reasons: planCheck.reasons }, { status: 403 });
  const old = await env.DB.prepare("SELECT user_id, doc FROM pages WHERE slug=?").bind(slug).first<{user_id:number;doc:string}>();
  if (old && old.user_id !== user.id) return Response.json({ error: "slug_unavailable" }, { status: 409 });
  if (!old && !HOSTED_LABEL.test(slug)) return Response.json({ error: "invalid_hosted_slug" }, { status: 400 });
  const oldAssets = oldReferences(old?.doc,env);
  const refs = collectPageAssetRefs(payload.doc, [env.PUBLIC_ORIGIN]);
  const managed: string[] = [];
  if (refs.length) {
    const keys = [...new Set(refs.map(ref=>ref.id))];
    const rows = await env.DB.prepare("SELECT r2_key,user_id,state,content_type,bound_slug,bound_niche,stream_kind FROM creator_media WHERE r2_key IN (SELECT value FROM json_each(?))")
      .bind(JSON.stringify(keys)).all<{r2_key:string;user_id:number;state:string;content_type:string;bound_slug:string|null;bound_niche:string|null;stream_kind:string|null}>();
    const owned = new Map(rows.results.map(row=>[row.r2_key,row]));
    for (const ref of refs) {
      const row = owned.get(ref.id);
      if (row && row.user_id === user.id && row.state === "ready") {
        const kind = row.content_type === "application/pdf" ? "pdf" : row.content_type.split("/")[0];
        if (kind !== ref.kind || (ref.pngOnly && row.content_type !== "image/png") ||
            (row.bound_slug && (row.bound_slug !== slug || row.bound_niche !== payload.doc.niche)))
          return Response.json({error:"media_scope_or_type_mismatch"},{status:403});
        managed.push(ref.id);
      } else if (row || ref.kind !== "image" || ref.pngOnly || !oldAssets.has(ref.id) || !LEGACY_MEDIA_KEY.test(ref.id) || !ref.id.startsWith(slug + "/"))
        return Response.json({ error: "invalid_media_owner_or_state" }, { status: 403 });
    }
  }
  const uniqueManaged = [...new Set(managed)];
  const doc = payload.doc;
  const nonce = crypto.randomUUID();
  const isIndexable = doc.seo?.indexable ? 1 : 0;
  const mediaWhere = uniqueManaged.length
    ? `AND (SELECT COUNT(*) FROM creator_media WHERE user_id=? AND state='ready' AND r2_key IN (SELECT value FROM json_each(?)) AND (bound_slug IS NULL OR (bound_slug=? AND bound_niche=?)))=?`
    : "";
  // The limit check, ownership check, current subscription check and write are
  // one SQL statement. Concurrent distinct slugs cannot both take the last slot.
  const publish = env.DB.prepare(
    `INSERT INTO pages (user_id,slug,niche,doc,status,is_indexable,updated_at,publish_nonce)
     SELECT ?,?,?,?,'published',?,datetime('now'),?
     WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND google_sub=? AND status='active' AND plan=? AND ${ACTIVE_SUBSCRIPTION})
     AND (EXISTS(SELECT 1 FROM pages WHERE user_id=? AND slug=? AND status!='deleted')
       OR EXISTS(SELECT 1 FROM users WHERE id=? AND role='developer' AND status='active' AND plan!='free')
       OR (SELECT COUNT(*) FROM pages WHERE user_id=? AND status!='deleted') < ?)
     AND (? != 'free' OR NOT EXISTS(SELECT 1 FROM pages WHERE user_id=? AND status!='deleted' AND slug!=?))
     AND (EXISTS(SELECT 1 FROM pages WHERE slug=? AND user_id=?) OR NOT EXISTS(SELECT 1 FROM slug_aliases WHERE old_slug=?))
     ${mediaWhere}
     ON CONFLICT(slug) DO UPDATE SET niche=excluded.niche,doc=excluded.doc,status='published',
       is_indexable=excluded.is_indexable,updated_at=datetime('now'),publish_nonce=excluded.publish_nonce
       WHERE pages.user_id=excluded.user_id`)
    .bind(user.id,slug,doc.niche,JSON.stringify(doc),isIndexable,nonce,user.id,user.googleSub,plan,
      user.id,slug,user.id,user.id,PLAN_ENTITLEMENTS[plan].maxStagesPerAccount,plan,user.id,slug,slug,user.id,slug,
      ...(uniqueManaged.length ? [user.id,JSON.stringify(uniqueManaged),slug,doc.niche,uniqueManaged.length] : []));
  const claimed = "EXISTS(SELECT 1 FROM pages WHERE slug=? AND user_id=? AND publish_nonce=?)";
  const clear = env.DB.prepare(`DELETE FROM page_media_refs WHERE page_slug=? AND ${claimed}`).bind(slug,slug,user.id,nonce);
  const inserts = uniqueManaged.length ? [env.DB.prepare(`INSERT INTO page_media_refs(page_slug,r2_key) SELECT ?,value FROM json_each(?) WHERE ${claimed}`).bind(slug,JSON.stringify(uniqueManaged),slug,user.id,nonce)] : [];
  const result = await env.DB.batch([publish,clear,...inserts]);
  if (!result[0]?.meta.changes) return Response.json({ error: "stage_limit_or_plan_changed" }, { status: 409 });
  ctx.waitUntil(caches.default.delete(new Request(`${env.PUBLIC_ORIGIN}/${slug}`)));
  return Response.json({ ok: true, slug, plan, url: `${env.PUBLIC_ORIGIN}/${slug}`, subdomain: `https://${slug}.${new URL(env.PUBLIC_ORIGIN).hostname}` });
}

function matchesImage(bytes: Uint8Array, type: string): boolean {
  if (type === "image/png") return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n);
  if (type === "image/jpeg") return bytes.length >= 4 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  if (type === "image/webp") return bytes.length>=12 && new TextDecoder().decode(bytes.slice(0,4))==="RIFF" && new TextDecoder().decode(bytes.slice(8,12))==="WEBP";
  return false;
}

async function hasUntrackedLegacyMedia(env: Env, userId: number): Promise<boolean> {
  const pages = await env.DB.prepare("SELECT doc FROM pages WHERE user_id=? AND status!='deleted'").bind(userId).all<{doc:string}>();
  const refs = [];
  for (const p of pages.results) {
    try { const doc=JSON.parse(p.doc); if(!validatePageDoc(doc)) return true; refs.push(...collectPageAssetIds(doc,[env.PUBLIC_ORIGIN])); }
    catch { return true; }
  }
  const existing=[...new Set(refs)];
  if (!existing.length) return false;
  // Fail closed rather than undercount storage or assign unknown R2 objects to
  // users. Legacy pages aren't modified; an audited inventory can backfill.
  if (existing.length > 300) return true;
  for (let i=0;i<existing.length;i+=50) {
    const batch = existing.slice(i,i+50);
    const count = await env.DB.prepare(`SELECT COUNT(*) AS n FROM creator_media WHERE user_id=? AND r2_key IN (${batch.map(()=>"?").join(",")})`).bind(userId,...batch).first<{n:number}>();
    if (count?.n !== batch.length) return true;
  }
  return false;
}

async function handleInternalMediaUpload(body: string, env: Env): Promise<Response> {
  let payload: { email?: string; googleSub?: string; slug?: string; kind?: string; dataUrl?: string; niche?: Niche };
  try { payload = JSON.parse(body); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  if (!payload || typeof payload.slug !== "string" || typeof payload.kind !== "string" || typeof payload.dataUrl !== "string" || !SLUG.test(payload.slug) || RESERVED.has(payload.slug) || !MEDIA_KINDS.has(payload.kind)) return Response.json({ error: "invalid_media_request" }, { status: 400 });
  const user = await resolveUser(env, payload.email, payload.googleSub, true);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!PLAN_ENTITLEMENTS[user.plan].canUsePaidFeatures) return paidRequired();
  if (await hasUntrackedLegacyMedia(env,user.id)) return Response.json({ error: "legacy_media_requires_review" }, { status: 409 });
  const slug = payload.slug, kind = payload.kind;
  const niche=payload.niche===undefined?null:validNiche(payload.niche)?payload.niche:null;
  if(payload.niche!==undefined&&!niche)return Response.json({error:"invalid_media_scope"},{status:400});
  const existing = await env.DB.prepare("SELECT user_id FROM pages WHERE slug=?").bind(slug).first<{user_id:number}>();
  if (existing && existing.user_id !== user.id) return Response.json({ error: "slug_unavailable" }, { status: 409 });
  const match = payload.dataUrl.match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return Response.json({ error: "invalid_image_data" }, { status: 400 });
  if (match[2]!.length > 1_600_004) return Response.json({ error: "file_too_large" }, { status: 413 });
  let bytes: Uint8Array;
  try { bytes = Uint8Array.from(atob(match[2]!), c=>c.charCodeAt(0)); } catch { return Response.json({ error: "invalid_image_data" }, { status: 400 }); }
  if (!bytes.length || bytes.length > 1_200_000) return Response.json({ error: "file_too_large" }, { status: 413 });
  const contentType = match[1]!;
  if (!matchesImage(bytes,contentType)) return Response.json({ error: "invalid_image_data" }, { status: 415 });
  const ext = contentType === "image/png" ? "png" : contentType === "image/jpeg" ? "jpg" : "webp";
  const key = `${slug}/${kind}-${crypto.randomUUID().replaceAll("-","").slice(0,24)}.${ext}`;
  const limits = PLAN_ENTITLEMENTS[user.plan];
  // Reserve bytes before writing R2. Pending reservations count until explicitly
  // released; two concurrent uploads cannot both exceed a shared account cap.
  const reserved = await env.DB.prepare(`INSERT INTO creator_media(r2_key,user_id,bytes,kind,content_type,state,bound_slug,bound_niche)
    SELECT ?,?,?,?,?,'reserved',?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND google_sub=? AND status='active' AND plan=? AND ${ACTIVE_SUBSCRIPTION})
      AND COALESCE((SELECT SUM(bytes) FROM creator_media WHERE user_id=? AND COALESCE(bound_niche,'') NOT IN ('dj','apartment')),0)+? <= ?
      AND COALESCE((SELECT SUM(bytes) FROM creator_media WHERE user_id=?),0)+? <= ?
      AND COALESCE((SELECT SUM(bytes) FROM creator_media),0)+? <= ?
      AND (SELECT COUNT(*) FROM creator_media WHERE user_id=?) < ?
      AND NOT EXISTS(SELECT 1 FROM pages WHERE slug=? AND (user_id!=? OR (? IS NOT NULL AND status!='deleted' AND niche!=?)))
    AND (EXISTS(SELECT 1 FROM pages WHERE user_id=? AND slug=? AND status!='deleted') OR EXISTS(SELECT 1 FROM users WHERE id=? AND role='developer' AND status='active') OR (SELECT COUNT(*) FROM pages WHERE user_id=? AND status!='deleted') < ?)`)
    .bind(key,user.id,bytes.length,kind,contentType,niche?slug:null,niche,user.id,user.googleSub,user.plan,user.id,niche&&extendedNiche(niche)?0:bytes.length,limits.mediaBytes,user.id,bytes.length,getMediaByteLimit(user.plan,"dj"),bytes.length,globalBudget(env.MEDIA_GLOBAL_BYTES) ?? Number.MAX_SAFE_INTEGER,user.id,limits.maxPhotos*limits.maxStagesPerAccount*2,slug,user.id,niche,niche,user.id,slug,user.id,user.id,limits.maxStagesPerAccount).run();
  if (!reserved.meta.changes) return Response.json({ error: "media_quota_or_plan_changed" }, { status: 409 });
  try {
    await env.ASSETS.put(key, bytes, { httpMetadata: { contentType, cacheControl: "public, max-age=300, immutable" } });
    const done = await env.DB.prepare("UPDATE creator_media SET state='ready' WHERE r2_key=? AND state='reserved'").bind(key).run();
    if (!done.meta.changes) throw new Error("media_reservation_missing");
  } catch {
    // A successful D1 transition may have committed despite a lost response.
    // Never delete a ready object; it may already have a published reference.
    try {
      const current = await env.DB.prepare("SELECT state FROM creator_media WHERE r2_key=?").bind(key).first<{state:string}>();
      if (current?.state === "ready") return Response.json({ok:true,key,url:`${env.PUBLIC_ORIGIN}/media/${key}`,bytes:bytes.length});
      const cleanup = await env.DB.prepare("UPDATE creator_media SET state='deleting' WHERE r2_key=? AND state='reserved'").bind(key).run();
      if (cleanup.meta.changes) { await env.ASSETS.delete(key); await env.DB.prepare("DELETE FROM creator_media WHERE r2_key=? AND state='deleting'").bind(key).run(); }
    } catch { /* preserve reservation when uncertain */ }
    return Response.json({ error: "media_upload_failed" }, { status: 502 });
  }
  return Response.json({ ok: true, key, url: `${env.PUBLIC_ORIGIN}/media/${key}`, bytes: bytes.length });
}

async function handleInternalMediaRemove(body: string, env: Env): Promise<Response> {
  let p: {email?:string;googleSub?:string;key?:string};
  try { p = JSON.parse(body); } catch { return Response.json({ error: "invalid_json" }, { status: 400 }); }
  if (!p || typeof p.key !== "string" || !(MEDIA_KEY.test(p.key) || STREAM_KEY.test(p.key))) return Response.json({error:"invalid_media_key"},{status:400});
  const user = await resolveUser(env,p.email,p.googleSub);
  if (!user) return Response.json({error:"unauthorized"},{status:401});
  // Removal is a user-controlled cleanup, also allowed for expired owners;
  // it cannot touch a file still referenced by a page, or an in-flight write.
  const claimed = await env.DB.prepare(`UPDATE creator_media SET state='deleting' WHERE r2_key=? AND user_id=?
     AND (state IN ('ready','deleting') OR (state='reserved' AND julianday(created_at)<julianday('now','-1 day')))
     AND NOT EXISTS(SELECT 1 FROM page_media_refs WHERE r2_key=?)
     AND NOT EXISTS(SELECT 1 FROM creator_draft_media_refs WHERE r2_key=?)`).bind(p.key,user.id,p.key,p.key).run();
  if (!claimed.meta.changes) return Response.json({error:"media_in_use_or_not_found"},{status:409});
  try {
    await env.ASSETS.delete(p.key);
    await env.DB.prepare("DELETE FROM creator_media WHERE r2_key=? AND user_id=? AND state='deleting'").bind(p.key,user.id).run();
  } catch { return Response.json({error:"media_remove_failed"},{status:502}); }
  return Response.json({ok:true});
}

async function handleStreamUpload(req:Request,url:URL,env:Env):Promise<Response> {
  const cap=globalBudget(env.MEDIA_GLOBAL_BYTES);
  if(env.MEDIA_STREAM_ENABLED!=="true" || cap===null) return Response.json({error:"media_stream_disabled"},{status:503});
  const identity=await sessionIdentity(req,env);
  const user=identity?await resolveUser(env,identity.email,identity.googleSub):null;
  if(!user) return Response.json({error:"login_required"},{status:401});
  if(!PLAN_ENTITLEMENTS[user.plan].canUsePaidFeatures) return paidRequired();
  const slug=url.searchParams.get("slug")||"", niche=url.searchParams.get("niche")||"",kind=url.searchParams.get("kind")||"";
  if(!SLUG.test(slug)||RESERVED.has(slug)||!validNiche(niche)) return Response.json({error:"invalid_media_scope"},{status:400});
  const type=req.headers.get("content-type")||"",fmt=streamFormat(type,kind);
  if(!fmt || (fmt.category!=="image"&&!extendedNiche(niche))) return Response.json({error:"unsupported_media_type"},{status:415});
  const declared=req.headers.get("content-length");
  if(!declared||!/^\d+$/.test(declared)||!req.body) return Response.json({error:"content_length_required"},{status:411});
  const length=Number(declared), maxFile=fmt.category==="image"?STREAM_IMAGE_MAX_BYTES:STREAM_MAX_BYTES;
  if(!Number.isSafeInteger(length)||length<1||length>maxFile||length>getMediaByteLimit(user.plan,niche as Niche)) return Response.json({error:"file_too_large"},{status:413});
  if(await hasUntrackedLegacyMedia(env,user.id)) return Response.json({error:"legacy_media_requires_review"},{status:409});
  const key=`${slug}/${kind}-${crypto.randomUUID().replaceAll("-","").slice(0,24)}.${fmt.ext}`;
  const limits=PLAN_ENTITLEMENTS[user.plan];
  // Count reservations, ready and deleting against budget until physical delete.
  // Legacy rows have NULL niche and count against ordinary budget.
  const ordinary=extendedNiche(niche)?0:length;
  const maximum=getMediaByteLimit(user.plan,"dj");
  const result=await env.DB.prepare(`INSERT INTO creator_media(r2_key,user_id,bytes,kind,content_type,state,bound_slug,bound_niche,stream_kind)
    SELECT ?,?,?,?,?,'reserved',?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND google_sub=? AND status='active' AND plan=? AND ${ACTIVE_SUBSCRIPTION})
    AND NOT EXISTS(SELECT 1 FROM pages WHERE slug=? AND (user_id!=? OR (status!='deleted' AND niche!=?)))
    AND (EXISTS(SELECT 1 FROM pages WHERE user_id=? AND slug=? AND status!='deleted') OR
      (SELECT COUNT(*) FROM pages WHERE user_id=? AND status!='deleted') < ?)
    AND COALESCE((SELECT SUM(bytes) FROM creator_media WHERE user_id=? AND COALESCE(bound_niche,'') NOT IN ('dj','apartment')),0)+? <= ?
    AND COALESCE((SELECT SUM(bytes) FROM creator_media WHERE user_id=?),0)+? <= ?
    AND COALESCE((SELECT SUM(bytes) FROM creator_media),0)+? <= ?
    AND (SELECT COUNT(*) FROM creator_media WHERE user_id=?) < ?`)
    .bind(key,user.id,length,MEDIA_KINDS.has(kind)?kind:"tile",type,slug,niche,kind,
      user.id,user.googleSub,user.plan,slug,user.id,niche,user.id,slug,user.id,limits.maxStagesPerAccount,
      user.id,ordinary,limits.mediaBytes,user.id,length,maximum,length,cap,user.id,limits.maxPhotos*limits.maxStagesPerAccount*3).run();
  if(!result.meta.changes) return Response.json({error:"media_quota_or_plan_changed"},{status:409});
  try {
    const body=await checkedBody(req.body,length,type);
    const fixed=new FixedLengthStream(length);
    const abort = new AbortController();
    const pumped=body.pipeTo(fixed.writable,{signal:abort.signal});
    // R2 requires known-length streams; never allocate full 100MB request in memory.
    // Wait for both sides to settle before deletion, so a late R2 completion
    // cannot revive an object after its quota reservation has been released.
    const stored=env.ASSETS.put(key,fixed.readable,{httpMetadata:{contentType:type}})
      .catch(err=>{abort.abort();throw err;});
    const outcomes=await Promise.allSettled([stored,pumped]);
    if(outcomes.some(o=>o.status==="rejected")) throw new Error("stream_write_failed");
    const done=await env.DB.prepare("UPDATE creator_media SET state='ready' WHERE r2_key=? AND state='reserved'").bind(key).run();
    if(!done.meta.changes) throw new Error("media_reservation_missing");
  } catch(err) {
    try {
      const row=await env.DB.prepare("SELECT state FROM creator_media WHERE r2_key=?").bind(key).first<{state:string}>();
      if(row?.state==="ready") return Response.json({ok:true,key,bytes:length,url:`${env.PUBLIC_ORIGIN}/media/${key}`,contentType:type});
      const claimed=await env.DB.prepare("UPDATE creator_media SET state='deleting' WHERE r2_key=? AND state='reserved'").bind(key).run();
      if(claimed.meta.changes) {await env.ASSETS.delete(key);await env.DB.prepare("DELETE FROM creator_media WHERE r2_key=? AND state='deleting'").bind(key).run();}
    } catch { /* reservation stays as a conservative quota charge */ }
    return Response.json({error:err instanceof Error && err.message==="invalid_media_magic"?"invalid_media_type":"media_upload_failed"},{status:err instanceof Error && err.message==="invalid_media_magic"?415:502});
  }
  return Response.json({ok:true,key,bytes:length,url:`${env.PUBLIC_ORIGIN}/media/${key}`,contentType:type});
}

async function handleMediaGet(key: string, req: Request, env: Env): Promise<Response> {
  if (!LEGACY_MEDIA_KEY.test(key) && !STREAM_KEY.test(key)) return new Response("Not found", { status: 404 });
  const managed = await env.DB.prepare("SELECT state,content_type,bytes,stream_kind FROM creator_media WHERE r2_key=?").bind(key).first<{state:string;content_type:string;bytes:number;stream_kind:string|null}>();
  if (managed) {
    if (managed.state !== "ready") return new Response("Not found",{status:404});
    const reference = await env.DB.prepare("SELECT 1 AS present FROM page_media_refs r JOIN pages p ON p.slug=r.page_slug WHERE r.r2_key=? AND p.status='published' LIMIT 1").bind(key).first();
    if (!reference) return new Response("Not found",{status:404});
  } else if (STREAM_KEY.test(key) || (MEDIA_KEY.test(key) && /-[a-f0-9]{24}\./.test(key))) {
    return new Response("Not found",{status:404});
  }
  const rangeHeader=req.headers.get("range");
  const head = managed ? {size:managed.bytes} : (rangeHeader || req.method==="HEAD") ? await env.ASSETS.head(key) : null;
  const range = head ? parseRange(rangeHeader,head.size):null;
  if(range===false) return new Response(null,{status:416,headers:{"content-range":`bytes */${head!.size}`,"accept-ranges":"bytes"}});
  const obj = req.method==="HEAD"?await env.ASSETS.head(key):await env.ASSETS.get(key,range?{range}:undefined);
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  if(managed) headers.set("content-type",managed.content_type);
  headers.set("cache-control", managed ? "public, max-age=60" : "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy","default-src 'none'; sandbox");
  headers.set("accept-ranges","bytes");
  if(managed?.content_type==="application/pdf") headers.set("content-disposition",'attachment; filename="document.pdf"');
  if(range && head) {
    headers.set("content-range",`bytes ${range.offset}-${range.offset+range.length-1}/${head.size}`);
    headers.set("content-length",String(range.length));
  } else if(head) headers.set("content-length",String(head.size));
  return new Response(req.method!=="HEAD"?(obj as R2ObjectBody).body:null,{status:range?206:200,headers});
}

async function handleFanCapture(slug: string, req: Request, env: Env): Promise<Response> {
  const page = await env.DB.prepare("SELECT p.id FROM pages p JOIN users u ON u.id=p.user_id WHERE p.slug=? AND p.status='published' AND u.status='active' AND u.plan IN ('xrv','xlv') AND (u.plan_expires_at IS NULL OR u.plan_expires_at='' OR julianday(u.plan_expires_at)>julianday('now'))")
    .bind(slug)
    .first<{ id: number }>();
  if (!page) return Response.json({ ok: false, error: "page_not_found" }, { status: 404 });

  let contact = "";
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    const j = (await req.json().catch(() => ({}))) as { contact?: string };
    contact = String(j.contact || "").trim().slice(0, 120);
  } else {
    const fd = await req.formData().catch(() => null);
    contact = String(fd?.get("contact") || "").trim().slice(0, 120);
  }
  if (contact.length < 4) return Response.json({ ok: false, error: "invalid_contact" }, { status: 400 });

  await env.DB.prepare("INSERT INTO fans (page_id, contact) VALUES (?, ?)").bind(page.id, contact).run();
  if (!ct.includes("application/json")) {
    return new Response(
      `<!doctype html><html lang="id"><body style="font-family:system-ui;background:#0b0720;color:#fff;display:grid;place-items:center;min-height:100vh;text-align:center"><div><h2>Tercatat!</h2><p>Kontakmu tersimpan privat untuk pemilik panggung <b>swink.my.id/${slug}</b>.</p><a href="/${slug}" style="color:#22d3ee">← Kembali ke panggung</a></div></body></html>`,
      { headers: { "content-type": "text/html; charset=utf-8" } }
    );
  }
  return Response.json({ ok: true });
}

async function handleInternalDashboard(email: string, googleSub: string, env: Env): Promise<Response> {
  const user = await resolveUser(env, email, googleSub, true);
  if (!user) return Response.json({ ok: false, error: "missing_user" }, { status: 401 });

  const { results: pages } = await env.DB.prepare(
    `SELECT p.id, p.slug, p.niche, p.status, p.is_indexable, p.updated_at,
            COALESCE((SELECT SUM(n) FROM link_clicks c WHERE c.page_id = p.id AND c.day >= date('now', '-6 days')), 0) AS clicks7d,
            COALESCE((SELECT COUNT(*) FROM fans f WHERE f.page_id = p.id), 0) AS fansCount
     FROM pages p WHERE p.user_id = ? AND p.status != 'deleted' ORDER BY p.updated_at DESC`
  )
    .bind(user.id)
    .all();

  const { results: domains } = await env.DB.prepare(
    `SELECT d.hostname, d.cname_target, d.status, d.verified_at, p.slug
     FROM custom_domains d JOIN pages p ON p.id = d.page_id WHERE p.user_id = ? ORDER BY d.created_at DESC`
  )
    .bind(user.id)
    .all();

  return Response.json({ ok: true, plan: user.plan, plan_expires_at: user.planExpiresAt, role: user.role, pages, domains });
}

async function handleInternalFans(slug: string, email: string, googleSub: string, env: Env): Promise<Response> {
  const user = await resolveUser(env, email, googleSub);
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const page = await env.DB.prepare("SELECT id FROM pages WHERE slug = ? AND user_id = ?").bind(slug, user.id).first<{ id: number }>();
  if (!page) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  const { results } = await env.DB.prepare("SELECT contact, created_at FROM fans WHERE page_id = ? ORDER BY id DESC LIMIT 2000").bind(page.id).all();
  return Response.json({ ok: true, fans: results });
}

async function handleInternalDelete(slug: string, email: string, googleSub: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await resolveUser(env, email, googleSub);
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const nonce = crypto.randomUUID();
  const result = await env.DB.batch([
    env.DB.prepare("UPDATE pages SET status='deleted',updated_at=datetime('now'),publish_nonce=? WHERE slug=? AND user_id=? AND status!='deleted'").bind(nonce,slug,user.id),
    env.DB.prepare("DELETE FROM page_media_refs WHERE page_slug=? AND EXISTS(SELECT 1 FROM pages WHERE slug=? AND user_id=? AND publish_nonce=?)").bind(slug,slug,user.id,nonce)
  ]);
  if (!result[0]?.meta.changes) return Response.json({error:"page_not_found"},{status:404});
  ctx.waitUntil(caches.default.delete(new Request(`${env.PUBLIC_ORIGIN}/${slug}`)));
  return Response.json({ ok: true, slug });
}

async function handleInternalDomainVerify(body: string, env: Env): Promise<Response> {
  let payload: { email?: string; googleSub?: string; slug?: string; hostname?: string };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const user = payload ? await resolveUser(env, payload.email, payload.googleSub, true) : null;
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (user.plan === "free") return Response.json({ error: "plan_required" }, { status: 403 });

  if (typeof payload.hostname !== "string" || typeof payload.slug !== "string" || !SLUG.test(payload.slug)) return Response.json({error:"invalid_hostname"},{status:422});
  const hostname = payload.hostname.trim().toLowerCase();
  if (!HOST_RE.test(hostname) || [new URL(env.PUBLIC_ORIGIN).hostname,new URL(env.PRO_ORIGIN || "https://swink-xrvlv.my.id").hostname,new URL(env.AI_ORIGIN || "https://swink-ai.my.id").hostname].some(host=>hostname===host||hostname.endsWith("."+host))) {
    return Response.json({ error: "invalid_hostname" }, { status: 422 });
  }
  const page = await env.DB.prepare("SELECT id FROM pages WHERE slug = ? AND user_id = ? AND status = 'published'")
    .bind(payload.slug || "", user.id)
    .first<{ id: number }>();
  if (!page) return Response.json({ error: "page_not_found" }, { status: 404 });

  // A CNAME does not prove that this account owns the domain, nor that TLS
  // and provider hostname routing are active. Do not sell or activate an
  // unprovisioned custom hostname. Re-enable through a scoped ownership
  // challenge and verified provider activation, not a DNS match alone.
  return Response.json({ok:false,error:"custom_domain_not_available"},{status:503,headers:{"cache-control":"no-store"}});
}

async function handleTrackClick(slug: string, blockId: string, env: Env): Promise<Response> {
  const row = await env.DB.prepare("SELECT p.id FROM pages p JOIN users u ON u.id=p.user_id WHERE p.slug=? AND p.status='published' AND u.status='active' AND u.plan IN ('xrv','xlv') AND (u.plan_expires_at IS NULL OR u.plan_expires_at='' OR julianday(u.plan_expires_at)>julianday('now'))")
    .bind(slug)
    .first<{ id: number }>();
  if (!row) return Response.json({ ok: false }, { status: 404 });
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare(
    `INSERT INTO link_clicks (page_id, block_id, day, n) VALUES (?, ?, ?, 1)
     ON CONFLICT(page_id, block_id, day) DO UPDATE SET n = n + 1`
  )
    .bind(row.id, blockId, day)
    .run();
  return Response.json({ ok: true });
}

async function handlePageStats(slug: string, env: Env, user: Creator): Promise<Response> {
  const page = await env.DB.prepare(
    "SELECT id FROM pages WHERE slug=? AND user_id=? AND status!='deleted'"
  )
    .bind(slug,user.id)
    .first<{ id: number }>();
  if (!page) return Response.json({ ok: false, total7d: 0, byBlock: [] }, { status: 404 });

  const { results } = await env.DB.prepare(
    "SELECT block_id, SUM(n) AS clicks FROM link_clicks WHERE page_id = ? AND day >= date('now', '-6 days') GROUP BY block_id ORDER BY clicks DESC"
  )
    .bind(page.id)
    .all<{ block_id: string; clicks: number }>();

  const total7d = results.reduce((sum, r) => sum + Number(r.clicks || 0), 0);
  return Response.json({ ok: true, slug, plan: user.plan, total7d, byBlock: results, breakdownLocked: false },{headers:{"cache-control":"no-store"}});
}

function withSecurityHeaders(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  headers.set("x-content-type-options", "nosniff");
  headers.set("x-frame-options", "DENY");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

async function customDomainPage(host: string, req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const row = await env.DB.prepare(
    "SELECT p.slug FROM custom_domains d JOIN pages p ON p.id=d.page_id JOIN users u ON u.id=p.user_id WHERE d.hostname = ? AND d.status = 'active' AND p.status = 'published' AND u.status='active' AND u.plan IN ('xrv','xlv') AND (u.plan_expires_at IS NULL OR u.plan_expires_at='' OR julianday(u.plan_expires_at)>julianday('now'))"
  ).bind(host).first<{ slug: string }>();
  if (!row) return new Response("Domain belum terhubung atau belum aktif", { status: 404 });
  return creatorPage(row.slug, req, env, ctx);
}

async function creatorPage(slug: string, req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const cache = caches.default;

  const row = await env.DB.prepare(
    "SELECT p.id, p.doc, p.status, p.is_indexable, u.plan, u.plan_expires_at, u.status AS user_status FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ?"
  ).bind(slug).first<{ id: number; doc: string; status: string; is_indexable: number; plan: string; plan_expires_at: string | null; user_status: string }>();
  if (!row) {
    const alias = await env.DB.prepare("SELECT p.slug FROM slug_aliases a JOIN pages p ON p.id = a.page_id WHERE a.old_slug = ?").bind(slug).first<{ slug: string }>();
    if (alias) return Response.redirect(`${env.PUBLIC_ORIGIN}/${alias.slug}`, 301);
    return new Response("Halaman tidak ditemukan", { status: 404 });
  }
  if (row.status === "deleted") return new Response("Halaman sudah dihapus", { status: 410 });
  if (row.status !== "published" || row.user_status !== "active") return new Response("Halaman tidak ditemukan", { status: 404 });

  let parsed: unknown;
  try {
    parsed = JSON.parse(row.doc);
  } catch {
    return new Response("Dokumen halaman rusak", { status: 500 });
  }
  if (!validatePageDoc(parsed)) return new Response("Dokumen halaman tidak valid", { status: 500 });

  // An expired plan must lose its watermark-free render immediately, even if
  // the scheduled sweep has not run yet.
  const plan = resolveEffectivePlan(row.plan, row.plan_expires_at);
  const host = new URL(req.url).hostname.toLowerCase();
  if (host === new URL(env.PRO_ORIGIN || "https://swink-xrvlv.my.id").hostname && plan === "free")
    return Response.redirect(`${env.PUBLIC_ORIGIN}/${slug}`,302);

  // Cache key includes a hash of doc+plan+indexable so a content change always
  // yields a new key: every colo re-renders instead of serving stale HTML.
  const version = renderVersion(row.doc, plan, row.is_indexable);
  const cacheKey = new Request(cacheKeyUrl(slug, version, req));
  const hit = await cache.match(cacheKey);
  if (hit) return req.method === "HEAD" ? new Response(null,{status:hit.status,headers:hit.headers}) : hit;

  const html = renderPublicPage(parsed, slug, env.PUBLIC_ORIGIN, { plan });
  const res = new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=60",
      "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; img-src https:; media-src ${new URL(env.PUBLIC_ORIGIN).origin}; form-action ${new URL(env.PUBLIC_ORIGIN).origin}; frame-src https://www.youtube-nocookie.com https://www.tiktok.com https://w.soundcloud.com; script-src '${AUTOPLAY_SCRIPT_HASH}' '${COUNTDOWN_SCRIPT_HASH}'; frame-ancestors 'none'`,
      ...(row.is_indexable ? {} : { "x-robots-tag": "noindex" }),
    },
  });
  ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return req.method === "HEAD" ? new Response(null,{status:res.status,headers:res.headers}) : res;
}

async function sitemapIndex(env: Env): Promise<Response> {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM pages WHERE is_indexable = 1 AND status = 'published'").first<{ n: number }>();
  const shards = Math.max(1, Math.ceil((r?.n ?? 0) / SHARD_SIZE));
  const items = [`<sitemap><loc>${env.PUBLIC_ORIGIN}/sitemap-marketing.xml</loc></sitemap>`];
  for (let i = 1; i <= shards; i++) items.push(`<sitemap><loc>${env.PUBLIC_ORIGIN}/sitemap-kreator-${i}.xml</loc></sitemap>`);
  return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.join("")}</sitemapindex>`);
}

async function sitemapShard(env: Env, n: number): Promise<Response> {
  if (!Number.isInteger(n) || n < 1) return new Response("Not found", { status: 404 });
  const { results } = await env.DB.prepare("SELECT slug, updated_at FROM pages WHERE is_indexable = 1 AND status = 'published' ORDER BY id LIMIT ? OFFSET ?").bind(SHARD_SIZE, (n - 1) * SHARD_SIZE).all<{ slug: string; updated_at: string }>();
  const urls = results.map((p) => `<url><loc>${env.PUBLIC_ORIGIN}/${p.slug}</loc><lastmod>${p.updated_at.slice(0, 10)}</lastmod></url>`);
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
}

function proxyToApi(targetUrl: string, req: Request): Promise<Response> {
  const headers = new Headers(req.headers);
  headers.delete("host");
  return fetch(targetUrl, {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body,
    redirect: "manual",
  });
}

const text = (body: string, type: string) => new Response(body, { headers: { "content-type": `${type}; charset=utf-8` } });
const xml = (body: string) => text(`<?xml version="1.0" encoding="UTF-8"?>${body}`, "application/xml");
