import { enforcePlanOnDoc, renderPublicPage, validatePageDoc, type PlanId } from "../../../packages/blocks/src/index.js";

export interface Env {
  DB: D1Database;
  ASSETS: R2Bucket;
  STATIC_ASSETS?: Fetcher;
  API_URL: string;
  PUBLIC_ORIGIN: string;
  AI_ORIGIN?: string;
  PRO_ORIGIN?: string;
  INTERNAL_SECRET?: string;
}

const RESERVED = new Set([
  "admin", "api", "www", "app", "login", "swink", "support", "studio", "daftar",
  "masuk", "pengaturan", "template", "fitur", "artikel", "harga", "panduan",
  "privasi", "ketentuan", "lapor", "blog", "sitemap", "robots", "cname"
]);
const SHARD_SIZE = 10000;
const SLUG = /^[a-z0-9-]{3,24}$/;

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
      if (SLUG.test(proSlug) && !RESERVED.has(proSlug)) return creatorPage(proSlug, req, env, ctx);
      return Response.redirect(`${env.PUBLIC_ORIGIN}/harga`, 302);
    }

    // Internal zero-touch auto-publish endpoint called by Phoenix API (HMAC-SHA256 signed)
    const pubMatch = path.match(/^\/internal\/pages\/([a-z0-9-]{3,24})\/publish$/);
    if (req.method === "POST" && pubMatch) {
      return handleInternalPublish(pubMatch[1]!, req, env, ctx);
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
      return customDomainPage(host, req, env, ctx);
    }

    if (path === "/robots.txt") {
      return text(
        `User-agent: *\nAllow: /\nDisallow: /daftar\nDisallow: /studio\nDisallow: /lapor\n\nSitemap: ${env.PUBLIC_ORIGIN}/sitemap.xml\n`,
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

    // 7-day aggregate click analytics for Studio (free: total; xrv/xlv: per-block breakdown)
    const statsMatch = path.match(/^\/api\/stats\/([a-z0-9-]{3,24})$/);
    if (req.method === "GET" && statsMatch) {
      return withSecurityHeaders(await handlePageStats(statsMatch[1]!, env));
    }

    // Domain Path 1A: Hosted canonical path (swink.my.id/{slug})
    const slug = path.slice(1).toLowerCase();
    if (SLUG.test(slug) && !RESERVED.has(slug)) return withSecurityHeaders(await creatorPage(slug, req, env, ctx));

    // Serve static marketing, Studio, guide, and preview assets directly from Workers Static Assets
    if (env.STATIC_ASSETS && !path.startsWith("/api/") && !path.startsWith("/auth/") && !path.startsWith("/ai")) {
      const staticRes = await env.STATIC_ASSETS.fetch(req);
      if (staticRes.status !== 404) return withSecurityHeaders(staticRes);
    }

    return proxyToApi(`${env.API_URL}${path}${url.search}`, req);
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(fetch(`${env.API_URL}/health`).catch(() => undefined));
    ctx.waitUntil(sitemapIndex(env));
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
  const isPaid = page.plan === "xrv" || page.plan === "xlv";
  return Response.json({
    ok: true,
    slug,
    plan: page.plan,
    total7d,
    byBlock: isPaid ? results : [],
    breakdownLocked: !isPaid
  });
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

async function handleInternalPublish(slug: string, req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (RESERVED.has(slug)) return Response.json({ error: "reserved_slug" }, { status: 400 });
  if (!env.INTERNAL_SECRET) return Response.json({ error: "not_configured" }, { status: 503 });

  const body = await req.text();
  const ts = req.headers.get("x-swink-ts") || "";
  const sig = req.headers.get("x-swink-sig") || "";
  if (!(await verifyHmac(env.INTERNAL_SECRET, ts, body, sig))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: { userId?: number; email?: string; googleSub?: string; plan?: string; doc?: unknown };
  try {
    payload = JSON.parse(body) as { userId?: number; email?: string; googleSub?: string; plan?: string; doc?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!validatePageDoc(payload.doc)) {
    return Response.json({ error: "invalid_page_doc" }, { status: 422 });
  }

  let resolvedUserId = payload.userId;
  if (!resolvedUserId && payload.email) {
    const cleanEmail = payload.email.trim().toLowerCase();
    await env.DB.prepare(
      "INSERT OR IGNORE INTO users (email, google_sub, plan) VALUES (?, ?, 'free')"
    )
      .bind(cleanEmail, payload.googleSub || null)
      .run();
    const u = await env.DB.prepare("SELECT id, plan FROM users WHERE email = ?")
      .bind(cleanEmail)
      .first<{ id: number; plan: string }>();
    if (u) {
      resolvedUserId = u.id;
      if (!payload.plan) payload.plan = u.plan;
    }
  }
  if (!resolvedUserId) {
    return Response.json({ error: "missing_user" }, { status: 401 });
  }

  const plan: PlanId = payload.plan === "xrv" || payload.plan === "xlv" ? payload.plan : "free";
  const planCheck = enforcePlanOnDoc(payload.doc, plan);
  if (!planCheck.ok) {
    return Response.json({ error: "plan_limit_exceeded", reasons: planCheck.reasons }, { status: 403 });
  }
  const doc = payload.doc;
  const isIndexable = doc.seo?.indexable ? 1 : 0;

  await env.DB.prepare(
    `INSERT INTO pages (user_id, slug, niche, doc, status, is_indexable, updated_at)
     VALUES (?, ?, ?, ?, 'published', ?, datetime('now'))
     ON CONFLICT(slug) DO UPDATE SET
       niche = excluded.niche,
       doc = excluded.doc,
       status = 'published',
       is_indexable = excluded.is_indexable,
       updated_at = datetime('now')
     WHERE pages.user_id = excluded.user_id`
  )
    .bind(resolvedUserId, slug, doc.niche, JSON.stringify(doc), isIndexable)
    .run();

  ctx.waitUntil(caches.default.delete(new Request(`${env.PUBLIC_ORIGIN}/${slug}`)));
  return Response.json({ ok: true, slug, url: `${env.PUBLIC_ORIGIN}/${slug}`, subdomain: `https://${slug}.${new URL(env.PUBLIC_ORIGIN).hostname}` });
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
  const hit = await cache.match(req);
  if (hit) return hit;

  const row = await env.DB.prepare(
    "SELECT p.id, p.doc, p.status, p.is_indexable, u.plan FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ?"
  ).bind(slug).first<{ id: number; doc: string; status: string; is_indexable: number; plan: string }>();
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
  if (!validatePageDoc(parsed)) {
    return new Response("Dokumen halaman tidak valid", { status: 500 });
  }

  const plan: PlanId = row.plan === "xrv" || row.plan === "xlv" ? row.plan : "free";
  const html = renderPublicPage(parsed, slug, env.PUBLIC_ORIGIN, { plan });
  const res = new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=3600",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https:; frame-ancestors 'none'",
      ...(row.is_indexable ? {} : { "x-robots-tag": "noindex" }),
    },
  });
  ctx.waitUntil(cache.put(req, res.clone()));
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
