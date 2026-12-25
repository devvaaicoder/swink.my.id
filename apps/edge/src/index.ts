import { reapExpiredPlans } from "./plan-sweep.js";
import { createPayment, paymentStatus, receipt } from "./payments.js";
import { handleDev } from "./dev-console.js";
import { cacheKeyUrl, purgePageCache, renderVersion } from "./page-cache.js";
import {
  enforcePlanOnDoc,
  normalizePlan,
  renderPublicPage,
  resolveEffectivePlan,
  validatePageDoc,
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
}

const RESERVED = new Set([
  "admin", "api", "www", "app", "login", "swink", "support", "studio", "daftar",
  "masuk", "pengaturan", "template", "fitur", "artikel", "harga", "bayar", "panduan",
  "dashboard", "media", "privasi", "ketentuan", "lapor", "blog", "sitemap", "robots", "cname"
]);
const SHARD_SIZE = 10000;
const SLUG = /^[a-z0-9-]{3,24}$/;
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
      const proSlug = path.slice(1).toLowerCase();
      if (SLUG.test(proSlug) && !RESERVED.has(proSlug)) return withSecurityHeaders(await creatorPage(proSlug, req, env, ctx));
      return Response.redirect(`${env.PUBLIC_ORIGIN}/harga`, 302);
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

    // Static-QRIS payment workflow: proof is mandatory; activation waits for review.
    if (req.method === "POST" && path === "/api/payments") return withSecurityHeaders(await createPayment(req, env));
    const paymentMatch = path.match(/^\/api\/payments\/([A-Za-z0-9_]+)$/);
    if (req.method === "GET" && paymentMatch) return withSecurityHeaders(await paymentStatus(req, paymentMatch[1]!, env));
    const receiptMatch = path.match(/^\/api\/payments\/([A-Za-z0-9_]+)\/receipt$/);
    if (req.method === "GET" && receiptMatch) return withSecurityHeaders(await receipt(req, receiptMatch[1]!, env));

    // Public R2 media serving: GET /media/{key}
    if (req.method === "GET" && path.startsWith("/media/")) {
      return handleMediaGet(path.slice("/media/".length), env);
    }

    // Public fan/lead capture: POST /api/fans/:slug
    const fanMatch = path.match(/^\/api\/fans\/([a-z0-9-]{3,24})$/);
    if (req.method === "POST" && fanMatch) {
      return withSecurityHeaders(await handleFanCapture(fanMatch[1]!, req, env));
    }

    // Domain Path 1B: Hosted subdomain ({slug}.swink.my.id -> 301 canonical)
    if (host.endsWith(`.${rootHost}`)) {
      const sub = host.slice(0, -(rootHost.length + 1));
      if (SLUG.test(sub) && !RESERVED.has(sub)) {
        return Response.redirect(`${env.PUBLIC_ORIGIN}/${sub}`, 301);
      }
    }

    // Domain Path 2: Custom domain (namamu.com -> active custom_domains lookup)
    if (host !== rootHost && !host.endsWith(`.${rootHost}`)) {
      return withSecurityHeaders(await customDomainPage(host, req, env, ctx));
    }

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
      return withSecurityHeaders(await handlePageStats(statsMatch[1]!, env));
    }

    // Domain Path 1A: Hosted canonical path (swink.my.id/{slug})
    const slug = path.slice(1).toLowerCase();
    if (SLUG.test(slug) && !RESERVED.has(slug)) return withSecurityHeaders(await creatorPage(slug, req, env, ctx));

    // Serve static marketing, Studio, Dashboard, guide, and preview assets from Workers Static Assets
    if (env.STATIC_ASSETS && !path.startsWith("/api/") && !path.startsWith("/auth/") && !path.startsWith("/ai")) {
      const staticRes = await env.STATIC_ASSETS.fetch(req);
      if (staticRes.status !== 404) return withSecurityHeaders(staticRes);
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
  const ts = req.headers.get("x-swink-ts") || "";
  const sig = req.headers.get("x-swink-sig") || "";
  if (!(await verifyHmac(env.INTERNAL_SECRET, ts, body, sig))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const pubMatch = path.match(/^\/internal\/pages\/([a-z0-9-]{3,24})\/publish$/);
  if (req.method === "POST" && pubMatch) return handleInternalPublish(pubMatch[1]!, body, env, ctx);

  const delMatch = path.match(/^\/internal\/pages\/([a-z0-9-]{3,24})$/);
  if (req.method === "DELETE" && delMatch) return handleInternalDelete(delMatch[1]!, url.searchParams.get("email") || "", env, ctx);

  if (req.method === "POST" && path === "/internal/media/upload") return handleInternalMediaUpload(body, env);
  if (req.method === "GET" && path === "/internal/dashboard") return handleInternalDashboard(url.searchParams.get("email") || "", env);

  const fansMatch = path.match(/^\/internal\/fans\/([a-z0-9-]{3,24})$/);
  if (req.method === "GET" && fansMatch) return handleInternalFans(fansMatch[1]!, url.searchParams.get("email") || "", env);

  if (req.method === "POST" && path === "/internal/domains/verify") return handleInternalDomainVerify(body, env);
  if (req.method === "POST" && path === "/internal/billing/upgrade") return handleInternalBillingUpgrade(body, env);

  return Response.json({ error: "not_found" }, { status: 404 });
}

/**
 * Resolves a user by email and returns the *effective* plan: a paid plan only
 * counts while `plan_expires_at` is still in the future, so an expired row can
 * never keep paid entitlements alive between sweeps.
 */
async function resolveUser(env: Env, email: string, googleSub?: string): Promise<{ id: number; plan: PlanId } | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;
  await env.DB.prepare("INSERT OR IGNORE INTO users (email, google_sub, plan) VALUES (?, ?, 'free')")
    .bind(cleanEmail, googleSub || null)
    .run();
  const row = await env.DB.prepare("SELECT id, plan, plan_expires_at FROM users WHERE email = ?")
    .bind(cleanEmail)
    .first<{ id: number; plan: string; plan_expires_at: string | null }>();
  if (!row) return null;
  return { id: row.id, plan: resolveEffectivePlan(row.plan, row.plan_expires_at) };
}

async function handleInternalPublish(slug: string, body: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (RESERVED.has(slug)) return Response.json({ error: "reserved_slug" }, { status: 400 });
  let payload: { userId?: number; email?: string; googleSub?: string; plan?: string; doc?: unknown };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!validatePageDoc(payload.doc)) return Response.json({ error: "invalid_page_doc" }, { status: 422 });

  const user = payload.email ? await resolveUser(env, payload.email, payload.googleSub) : null;
  const resolvedUserId = user?.id ?? payload.userId;
  if (!resolvedUserId) return Response.json({ error: "missing_user" }, { status: 401 });

  const plan: PlanId = user?.plan ?? normalizePlan(payload.plan);
  const planCheck = enforcePlanOnDoc(payload.doc, plan);
  if (!planCheck.ok) return Response.json({ error: "plan_limit_exceeded", reasons: planCheck.reasons }, { status: 403 });

  const doc = payload.doc;
  const isIndexable = doc.seo?.indexable ? 1 : 0;
  await env.DB.prepare(
    `INSERT INTO pages (user_id, slug, niche, doc, status, is_indexable, updated_at)
     VALUES (?, ?, ?, ?, 'published', ?, datetime('now'))
     ON CONFLICT(slug) DO UPDATE SET
       niche = excluded.niche, doc = excluded.doc, status = 'published',
       is_indexable = excluded.is_indexable, updated_at = datetime('now')
     WHERE pages.user_id = excluded.user_id`
  )
    .bind(resolvedUserId, slug, doc.niche, JSON.stringify(doc), isIndexable)
    .run();

  ctx.waitUntil(caches.default.delete(new Request(`${env.PUBLIC_ORIGIN}/${slug}`)));
  return Response.json({ ok: true, slug, plan, url: `${env.PUBLIC_ORIGIN}/${slug}`, subdomain: `https://${slug}.${new URL(env.PUBLIC_ORIGIN).hostname}` });
}

async function handleInternalMediaUpload(body: string, env: Env): Promise<Response> {
  let payload: { slug?: string; kind?: string; dataUrl?: string };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const slug = (payload.slug || "stage").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24) || "stage";
  const kind = payload.kind === "cover" || payload.kind === "tile" ? payload.kind : "avatar";
  const match = (payload.dataUrl || "").match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return Response.json({ error: "invalid_image_data" }, { status: 400 });

  const contentType = match[1]!;
  const binStr = atob(match[2]!);
  if (binStr.length > 1_200_000) return Response.json({ error: "file_too_large" }, { status: 413 });
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

  const ext = contentType === "image/png" ? "png" : contentType === "image/jpeg" ? "jpg" : "webp";
  const key = `${slug}/${kind}-${Date.now()}.${ext}`;
  await env.ASSETS.put(key, bytes, { httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" } });
  return Response.json({ ok: true, key, url: `${env.PUBLIC_ORIGIN}/media/${key}`, bytes: bytes.length });
}

async function handleMediaGet(key: string, env: Env): Promise<Response> {
  if (!/^[a-z0-9-]{1,24}\/[a-z0-9-]{1,40}\.(webp|png|jpg)$/.test(key)) {
    return new Response("Not found", { status: 404 });
  }
  const obj = await env.ASSETS.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  return new Response(obj.body, { headers });
}

async function handleFanCapture(slug: string, req: Request, env: Env): Promise<Response> {
  const page = await env.DB.prepare("SELECT id FROM pages WHERE slug = ? AND status = 'published'")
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

async function handleInternalDashboard(email: string, env: Env): Promise<Response> {
  const user = await resolveUser(env, email);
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

  return Response.json({ ok: true, plan: user.plan, pages, domains });
}

async function handleInternalFans(slug: string, email: string, env: Env): Promise<Response> {
  const user = await resolveUser(env, email);
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  const page = await env.DB.prepare("SELECT id FROM pages WHERE slug = ? AND user_id = ?").bind(slug, user.id).first<{ id: number }>();
  if (!page) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  const { results } = await env.DB.prepare("SELECT contact, created_at FROM fans WHERE page_id = ? ORDER BY id DESC LIMIT 2000").bind(page.id).all();
  return Response.json({ ok: true, fans: results });
}

async function handleInternalDelete(slug: string, email: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await resolveUser(env, email);
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  await env.DB.prepare("UPDATE pages SET status = 'deleted', updated_at = datetime('now') WHERE slug = ? AND user_id = ?").bind(slug, user.id).run();
  ctx.waitUntil(caches.default.delete(new Request(`${env.PUBLIC_ORIGIN}/${slug}`)));
  return Response.json({ ok: true, slug });
}

async function handleInternalDomainVerify(body: string, env: Env): Promise<Response> {
  let payload: { email?: string; slug?: string; hostname?: string };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const user = payload.email ? await resolveUser(env, payload.email) : null;
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (user.plan === "free") return Response.json({ error: "plan_required" }, { status: 403 });

  const hostname = (payload.hostname || "").trim().toLowerCase();
  if (!HOST_RE.test(hostname) || hostname.endsWith("swink.my.id")) {
    return Response.json({ error: "invalid_hostname" }, { status: 422 });
  }
  const page = await env.DB.prepare("SELECT id FROM pages WHERE slug = ? AND user_id = ? AND status = 'published'")
    .bind(payload.slug || "", user.id)
    .first<{ id: number }>();
  if (!page) return Response.json({ error: "page_not_found" }, { status: 404 });

  // REAL live DNS-over-HTTPS CNAME verification
  let matched = false;
  let observed: string[] = [];
  try {
    const doh = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=CNAME`, {
      headers: { accept: "application/dns-json" }
    });
    const ans = (await doh.json()) as { Answer?: Array<{ data?: string }> };
    observed = (ans.Answer || []).map((a) => String(a.data || "").replace(/\.$/, "").toLowerCase());
    matched = observed.some((d) => d === "cname.swink.my.id" || d === "swink.my.id");
  } catch {
    matched = false;
  }

  const status = matched ? "active" : "pending_dns";
  await env.DB.prepare(
    `INSERT INTO custom_domains (hostname, page_id, cname_target, status, verified_at)
     VALUES (?, ?, 'cname.swink.my.id', ?, CASE WHEN ? = 'active' THEN datetime('now') ELSE NULL END)
     ON CONFLICT(hostname) DO UPDATE SET page_id = excluded.page_id, status = excluded.status, verified_at = excluded.verified_at`
  )
    .bind(hostname, page.id, status, status)
    .run();

  return Response.json({ ok: true, hostname, status, cnameTarget: "cname.swink.my.id", observedCnames: observed });
}

async function handleInternalBillingUpgrade(body: string, env: Env): Promise<Response> {
  let payload: { email?: string; plan?: string; mode?: string; ref?: string };
  try {
    payload = JSON.parse(body) as typeof payload;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const user = payload.email ? await resolveUser(env, payload.email) : null;
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const nextPlan: PlanId = normalizePlan(payload.plan);
  const mode = payload.mode === "live" ? "live" : "sandbox";
  // Paid plans get a 30-day window; free (downgrade/cancel) clears the expiry.
  const expiresAt =
    nextPlan === "free"
      ? null
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await env.DB.prepare("UPDATE users SET plan = ?, plan_expires_at = ? WHERE id = ?")
    .bind(nextPlan, expiresAt, user.id)
    .run();
  await env.DB.prepare("INSERT INTO plan_events (user_id, from_plan, to_plan, source, note) VALUES (?, ?, ?, ?, ?)")
    .bind(user.id, user.plan, nextPlan, mode, payload.ref || `upgrade-${mode}`)
    .run();
  return Response.json({ ok: true, plan: nextPlan, mode });
}

async function handleTrackClick(slug: string, blockId: string, env: Env): Promise<Response> {
  const row = await env.DB.prepare("SELECT id FROM pages WHERE slug = ? AND status = 'published'")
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

async function handlePageStats(slug: string, env: Env): Promise<Response> {
  const page = await env.DB.prepare(
    "SELECT p.id, u.plan FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ?"
  )
    .bind(slug)
    .first<{ id: number; plan: string }>();
  if (!page) return Response.json({ ok: false, total7d: 0, byBlock: [] }, { status: 404 });

  const { results } = await env.DB.prepare(
    "SELECT block_id, SUM(n) AS clicks FROM link_clicks WHERE page_id = ? AND day >= date('now', '-6 days') GROUP BY block_id ORDER BY clicks DESC"
  )
    .bind(page.id)
    .all<{ block_id: string; clicks: number }>();

  const total7d = results.reduce((sum, r) => sum + Number(r.clicks || 0), 0);
  const isPaid = page.plan !== "free";
  return Response.json({ ok: true, slug, plan: page.plan, total7d, byBlock: isPaid ? results : [], breakdownLocked: !isPaid });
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
    "SELECT p.slug FROM custom_domains d JOIN pages p ON p.id = d.page_id WHERE d.hostname = ? AND d.status = 'active' AND p.status = 'published'"
  ).bind(host).first<{ slug: string }>();
  if (!row) return new Response("Domain belum terhubung atau belum aktif", { status: 404 });
  return creatorPage(row.slug, req, env, ctx);
}

async function creatorPage(slug: string, req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const cache = caches.default;

  const row = await env.DB.prepare(
    "SELECT p.id, p.doc, p.status, p.is_indexable, u.plan, u.plan_expires_at FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ?"
  ).bind(slug).first<{ id: number; doc: string; status: string; is_indexable: number; plan: string; plan_expires_at: string | null }>();
  if (!row) {
    const alias = await env.DB.prepare("SELECT p.slug FROM slug_aliases a JOIN pages p ON p.id = a.page_id WHERE a.old_slug = ?").bind(slug).first<{ slug: string }>();
    if (alias) return Response.redirect(`${env.PUBLIC_ORIGIN}/${alias.slug}`, 301);
    return new Response("Halaman tidak ditemukan", { status: 404 });
  }
  if (row.status === "deleted") return new Response("Halaman sudah dihapus", { status: 410 });
  if (row.status !== "published") return new Response("Halaman tidak ditemukan", { status: 404 });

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

  // Cache key includes a hash of doc+plan+indexable so a content change always
  // yields a new key: every colo re-renders instead of serving stale HTML.
  const version = renderVersion(row.doc, plan, row.is_indexable);
  const cacheKey = new Request(cacheKeyUrl(slug, version, req));
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const html = renderPublicPage(parsed, slug, env.PUBLIC_ORIGIN, { plan });
  const res = new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=60",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https:; form-action 'self'; frame-ancestors 'none'",
      ...(row.is_indexable ? {} : { "x-robots-tag": "noindex" }),
    },
  });
  ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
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
