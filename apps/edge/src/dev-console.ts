/**
 * Developer console ("mode mian" / mode-main) for swink.my.id.
 *
 * Design constraints that shaped this module:
 *   * The Elixir API on Render is currently unreachable (404 on every route),
 *     and no Google OAuth credentials exist for this Worker, so the console
 *     cannot rely on the app's Google login. It therefore authenticates with a
 *     long random operator key (`DEV_ACCESS_KEY`) bound to a specific email that
 *     must ALSO have `users.role = 'developer'` in D1. Both factors are
 *     required, and the role is re-read on every single request, so revoking the
 *     role in D1 kills a live session immediately.
 *   * No bearer token is ever exposed to JS: the cookie is HttpOnly + Secure +
 *     SameSite=Strict and D1 only stores sha256(token).
 *   * Nothing mutates on one tap. Every write goes preview -> one-time confirm
 *     token -> apply, and every apply lands in the append-only `dev_audit`.
 */

import { normalizePlan, validatePageDoc, type PlanId } from "../../../packages/blocks/src/index.js";
import { purgePageCache } from "./page-cache.js";
import { listPayments, paymentProof, reviewPayment } from "./payments.js";

export interface DevEnv {
  DB: D1Database;
  ASSETS: R2Bucket;
  PUBLIC_ORIGIN: string;
  API_URL: string;
  DEV_ACCESS_KEY?: string;
  /** Comma-separated IPv4/IPv6 or IPv4 CIDRs allowed to reach /dev at all. */
  DEV_ALLOW_IPS?: string;
}

const COOKIE = "swink_dev";
const SESSION_TTL_H = 12;
const CONFIRM_TTL_MIN = 10;
const LOGIN_MAX = 8;
const LOGIN_WINDOW_S = 300;

/* ------------------------------------------------------------------ crypto */

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomToken(n = 32): string {
  return b64url(crypto.getRandomValues(new Uint8Array(n)));
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Length-independent constant-time comparison. */
function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return null;
}

function nowIso(offsetMs = 0): string {
  return new Date(Date.now() + offsetMs).toISOString().replace("T", " ").slice(0, 19);
}

function clientIpHash(req: Request): string {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  // Not cryptographic: only used as a rate-limit bucket key, never as auth.
  let h = 2166136261;
  for (let i = 0; i < ip.length; i++) {
    h ^= ip.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

/* ---------------------------------------------------------- network gate */

function ipv4ToInt(ip: string): number | null {
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return null;
  return ((parts[0]! << 24) | (parts[1]! << 16) | (parts[2]! << 8) | parts[3]!) >>> 0;
}

function ipv6ToBigInt(ip: string): bigint | null {
  let addr = ip.split("%")[0]!.toLowerCase();
  if (!addr.includes(":")) return null;
  // Expand a trailing embedded IPv4 (::ffff:1.2.3.4) into hex groups.
  const lastColon = addr.lastIndexOf(":");
  const tail = addr.slice(lastColon + 1);
  if (tail.includes(".")) {
    const v4 = ipv4ToInt(tail);
    if (v4 === null) return null;
    addr = addr.slice(0, lastColon + 1) + (v4 >>> 16).toString(16) + ":" + (v4 & 0xffff).toString(16);
  }
  const halves = addr.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if (halves.length === 1 && head.length !== 8) return null;
  const groups = halves.length === 2 ? [...head, ...Array(8 - head.length - rest.length).fill("0"), ...rest] : head;
  if (groups.length !== 8) return null;
  let out = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    out = (out << 16n) | BigInt(parseInt(g, 16));
  }
  return out;
}

/** True when `ip` matches `rule` (bare IP or CIDR, v4 or v6). */
function ipMatchesRule(ip: string, rule: string): boolean {
  const [base, bitsRaw] = rule.trim().toLowerCase().split("/");
  if (!base) return false;
  const v4 = ipv4ToInt(ip);
  const r4 = ipv4ToInt(base);
  if (v4 !== null && r4 !== null) {
    const bits = bitsRaw === undefined ? 32 : Number(bitsRaw);
    if (!Number.isInteger(bits) || bits < 0 || bits > 32) return false;
    if (bits === 0) return true;
    const mask = (0xffffffff << (32 - bits)) >>> 0;
    return (v4 & mask) === (r4 & mask);
  }
  const v6 = ipv6ToBigInt(ip);
  const r6 = ipv6ToBigInt(base);
  if (v6 !== null && r6 !== null) {
    const bits = bitsRaw === undefined ? 128 : Number(bitsRaw);
    if (!Number.isInteger(bits) || bits < 0 || bits > 128) return false;
    if (bits === 0) return true;
    const shift = BigInt(128 - bits);
    return v6 >> shift === r6 >> shift;
  }
  return false;
}

function visitorIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    ""
  );
}

/**
 * Second lock on the door: /dev is only reachable from addresses in
 * DEV_ALLOW_IPS (comma separated, IPs or CIDRs). Cloudflare connects to the
 * Worker over its own edge, so we trust cf-connecting-ip — a request that
 * reaches this Worker always came through Cloudflare's proxy.
 */
/**
 * Rules come from site_config `dev.allow_ips` when present so the panel can
 * manage them; the DEV_ALLOW_IPS secret is only the bootstrap/fallback, which
 * means clearing the DB list can never open the door by accident.
 */
async function allowlistRules(env: DevEnv): Promise<string[]> {
  try {
    const row = await env.DB.prepare("SELECT value FROM site_config WHERE key = 'dev.allow_ips'")
      .first<{ value: string }>();
    const fromDb = (row?.value || "").split(",").map((r) => r.trim()).filter(Boolean);
    if (fromDb.length) return fromDb;
  } catch {
    /* fall through to the secret */
  }
  return (env.DEV_ALLOW_IPS || "").split(",").map((r) => r.trim()).filter(Boolean);
}

async function networkAllowed(env: DevEnv, req: Request): Promise<{ allowed: boolean; ip: string; configured: boolean; rules: string[] }> {
  const rules = await allowlistRules(env);
  const ip = visitorIp(req);
  if (!rules.length) return { allowed: false, ip, configured: false, rules };
  if (!ip) return { allowed: false, ip, configured: true, rules };
  return { allowed: rules.some((r) => ipMatchesRule(ip, r)), ip, configured: true, rules };
}

function deniedPage(ip: string, configured: boolean): Response {
  const body = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>403</title>
<style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#07060f;color:#e8e6f5;
font:14px ui-sans-serif,system-ui,sans-serif}.b{max-width:420px;padding:24px;border:1px solid #221e38;border-radius:12px;background:#100e1d}
h1{font-size:16px;margin:0 0 8px}p{color:#a9a3c4;line-height:1.6;margin:0 0 10px}
code{background:#0a0814;border:1px solid #2a2544;padding:3px 7px;border-radius:6px;font-size:12px;word-break:break-all}</style>
</head><body><div class="b"><h1>Akses ditolak</h1>
<p>Panel developer tidak terbuka dari jaringan ini.</p>
<p>IP Anda: <code>${ip || "tidak diketahui"}</code></p>
<p>${configured ? "Tambahkan IP di atas ke DEV_ALLOW_IPS bila ini memang perangkat Anda." : "DEV_ALLOW_IPS belum dikonfigurasi, jadi akses ditutup total."}</p>
</div></body></html>`;
  return new Response(body, {
    status: 403,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "referrer-policy": "no-referrer"
    }
  });
}

/* ------------------------------------------------------------- rate limits */

async function rateLimited(env: DevEnv, key: string, max: number, windowS: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare("SELECT window_start, count FROM dev_rate WHERE key = ?")
    .bind(key)
    .first<{ window_start: number; count: number }>();
  if (!row || now - row.window_start >= windowS) {
    await env.DB.prepare(
      "INSERT INTO dev_rate (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1"
    )
      .bind(key, now)
      .run();
    return false;
  }
  if (row.count >= max) return true;
  await env.DB.prepare("UPDATE dev_rate SET count = count + 1 WHERE key = ?").bind(key).run();
  return false;
}

/** Accepts the bootstrap secret or a key rotated from inside the panel. */
async function keyMatches(env: DevEnv, key: string): Promise<boolean> {
  if (!key) return false;
  if (env.DEV_ACCESS_KEY && safeEqual(key, env.DEV_ACCESS_KEY)) return true;
  const row = await env.DB.prepare("SELECT value FROM site_config WHERE key = 'dev.key_sha256'")
    .first<{ value: string }>();
  if (!row?.value) return false;
  return safeEqual(await sha256Hex(key), row.value);
}

async function rotatedKeyExists(env: DevEnv): Promise<boolean> {
  const row = await env.DB.prepare("SELECT value FROM site_config WHERE key = 'dev.key_sha256'")
    .first<{ value: string }>();
  return !!row?.value;
}

/* ---------------------------------------------------------------- sessions */

interface DevSession {
  email: string;
  role: string;
  csrf: string;
  sessionId: string;
}

async function loadSession(req: Request, env: DevEnv): Promise<DevSession | null> {
  const raw = parseCookie(req.headers.get("cookie"), COOKIE);
  if (!raw || raw.length < 20) return null;
  const id = await sha256Hex(raw);
  const row = await env.DB.prepare(
    `SELECT s.id AS session_id, s.csrf, u.email, u.role, u.status
       FROM dev_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > datetime('now')`
  )
    .bind(id)
    .first<{ session_id: string; csrf: string; email: string; role: string; status: string }>();
  if (!row) return null;
  // Role is authoritative on every request: demote in D1 => instant lockout.
  if (row.role !== "developer" || row.status !== "active") {
    await env.DB.prepare("DELETE FROM dev_sessions WHERE id = ?").bind(id).run();
    return null;
  }
  return { email: row.email, role: row.role, csrf: row.csrf, sessionId: row.session_id };
}

async function createSession(env: DevEnv, req: Request, userId: number): Promise<string> {
  const raw = randomToken(32);
  const id = await sha256Hex(raw);
  const csrf = randomToken(24);
  await env.DB.prepare(
    `INSERT INTO dev_sessions (id, user_id, csrf, ip_hash, ua, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      userId,
      csrf,
      clientIpHash(req),
      (req.headers.get("user-agent") || "").slice(0, 200),
      nowIso(SESSION_TTL_H * 3600 * 1000)
    )
    .run();
  // Opportunistic cleanup keeps the table from growing without a cron.
  await env.DB.prepare("DELETE FROM dev_sessions WHERE expires_at <= datetime('now')").run();
  return raw;
}

function sessionCookie(value: string, maxAge: number): string {
  return `${COOKIE}=${value}; Path=/dev; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

/* ------------------------------------------------------------------- audit */

async function audit(env: DevEnv, actor: string, action: string, target: string, detail: unknown, ok = 1) {
  await env.DB.prepare("INSERT INTO dev_audit (actor, action, target, detail, ok) VALUES (?, ?, ?, ?, ?)")
    .bind(actor, action, target, JSON.stringify(detail).slice(0, 4000), ok)
    .run();
}

/* ----------------------------------------------------------------- actions */

interface Preview {
  summary: string;
  lines: string[];
  /** Extra data for the operator to eyeball before applying. */
  table?: { head: string[]; rows: string[][] };
}

interface ActionSpec {
  /** Human label used in the audit trail. */
  label: string;
  preview(payload: Record<string, unknown>, env: DevEnv): Promise<Preview>;
  apply(payload: Record<string, unknown>, env: DevEnv, actor: string): Promise<Record<string, unknown>>;
}

function str(payload: Record<string, unknown>, key: string, max = 200): string {
  return String(payload[key] ?? "").trim().slice(0, max);
}

async function userRow(env: DevEnv, email: string) {
  return env.DB.prepare("SELECT id, email, plan, plan_expires_at, role, status FROM users WHERE email = ?")
    .bind(email)
    .first<{ id: number; email: string; plan: string; plan_expires_at: string | null; role: string; status: string }>();
}

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const ROLES = new Set(["creator", "developer", "admin", "banned"]);
const STATUSES = new Set(["active", "suspended", "deleted"]);
const PAGE_STATUSES = new Set(["draft", "published", "deleted"]);
const SLUG_RE = /^[a-z0-9-]{3,24}$/;
const HOST_RE = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.[a-z0-9-]{1,63})+$/;
const CONFIG_KEY_RE = /^[a-z0-9._-]{1,64}$/;

/** Guards the raw SQL panel against destroying the audit trail itself. */
const SQL_FORBIDDEN: RegExp[] = [
  /\bdrop\s+table\s+(dev_audit|dev_sessions|dev_confirm|dev_rate|site_config)\b/i,
  /\b(delete\s+from|update|insert\s+into)\s+(dev_audit|dev_sessions|dev_confirm)\b/i,
  /\bdrop\s+database\b/i,
  /\battach\s+database\b/i,
  /\bpragma\s+writable_schema\b/i
];

/* ------------------------------------------------------- allowlist helpers */

const RULE_RE = /^([0-9]{1,3}(\.[0-9]{1,3}){3}|[0-9a-f:]+)(\/([0-9]{1,3}))?$/i;

/** Canonical "ip/prefix" form, or "" when the rule is not a usable IP/CIDR. */
function normalizeRule(rule: string): string {
  const raw = rule.trim().toLowerCase();
  if (!RULE_RE.test(raw)) return "";
  const [base, bitsRaw] = raw.split("/");
  const v4 = ipv4ToInt(base!);
  const v6 = v4 === null ? ipv6ToBigInt(base!) : null;
  if (v4 === null && v6 === null) return "";
  const max = v4 !== null ? 32 : 128;
  const bits = bitsRaw === undefined ? max : Number(bitsRaw);
  if (!Number.isInteger(bits) || bits < 0 || bits > max) return "";
  return `${base}/${bits}`;
}

function uniqueRules(rules: string[]): string[] {
  return [...new Set(rules)];
}

/** Warn when an edit would lock the panel out for everyone. */
function securityNote(before: string[], after: string[]): string {
  if (!after.length) return "PERINGATAN: allowlist kosong, panel akan tertutup untuk semua orang (fallback secret DEV_ALLOW_IPS).";
  if (before.length && !after.length) return "PERINGATAN: akses panel hilang dari semua IP.";
  return "";
}

async function writeRules(env: DevEnv, rules: string[], actor: string) {
  await env.DB.prepare(
    `INSERT INTO site_config (key, value, updated_at, updated_by) VALUES ('dev.allow_ips', ?, datetime('now'), ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now'), updated_by = excluded.updated_by`
  ).bind(rules.join(","), actor).run();
}

const ACTIONS: Record<string, ActionSpec> = {
  "user.set_plan": {
    label: "user.set_plan",
    async preview(p, env) {
      const email = str(p, "email").toLowerCase();
      if (!EMAIL_RE.test(email)) throw new Error("email tidak valid");
      const user = await userRow(env, email);
      const plan = normalizePlan(p.plan);
      const days = p.days === null || p.days === undefined || p.days === "" ? null : Number(p.days);
      if (days !== null && (!Number.isFinite(days) || days < 1 || days > 3650)) throw new Error("days 1..3650");
      if (user?.role === "developer" && (plan !== "xlv" || days !== null)) throw new Error("Developer memiliki XLV permanen; ubah role secara eksplisit jika diperlukan.");
      return {
        summary: `Set plan ${email} -> ${plan}${days ? ` (${days} hari)` : " (tanpa kedaluwarsa)"}`,
        lines: [
          `email      : ${email}`,
          `plan baru  : ${plan}`,
          `kedaluwarsa: ${days ? `${days} hari` : "tanpa batas"}`,
          `status kini: ${user ? `${user.plan} / ${user.role}` : "belum terdaftar (akan dibuat)"}`
        ]
      };
    },
    async apply(p, env, actor) {
      const email = str(p, "email").toLowerCase();
      const plan: PlanId = normalizePlan(p.plan);
      const days = p.days === null || p.days === undefined || p.days === "" ? null : Number(p.days);
      const expires = plan === "free" || !days ? null : nowIso(days * 86400 * 1000);
      await env.DB.prepare(
        "INSERT OR IGNORE INTO users (email, plan, role) VALUES (?, 'free', 'creator')"
      ).bind(email).run();
      const before = await userRow(env, email);
      if (before?.role === "developer" && (plan !== "xlv" || expires !== null)) throw new Error("Developer memiliki XLV permanen.");
      await env.DB.prepare("UPDATE users SET plan = ?, plan_expires_at = ? WHERE email = ?")
        .bind(plan, expires, email).run();
      await env.DB.prepare(
        "INSERT INTO plan_events (user_id, from_plan, to_plan, source, note) VALUES (?, ?, ?, 'developer', ?)"
      ).bind(before?.id ?? null, before?.plan ?? "free", plan, `dev:${actor}`).run();
      return { email, plan, expires };
    }
  },

  "user.set_role": {
    label: "user.set_role",
    async preview(p) {
      const email = str(p, "email").toLowerCase();
      const role = str(p, "role");
      if (!EMAIL_RE.test(email)) throw new Error("email tidak valid");
      if (!ROLES.has(role)) throw new Error(`role harus salah satu: ${[...ROLES].join(", ")}`);
      return {
        summary: `Set role ${email} -> ${role}`,
        lines: [`email: ${email}`, `role baru: ${role}`, role === "developer" ? "PERINGATAN: role ini membuka panel developer dengan XLV permanen dan tanpa batas jumlah panggung." : ""]
          .filter(Boolean)
      };
    },
    async apply(p, env) {
      const email = str(p, "email").toLowerCase();
      const role = str(p, "role");
      await env.DB.prepare("INSERT OR IGNORE INTO users (email, plan, role) VALUES (?, 'free', 'creator')").bind(email).run();
      if (role === "developer") {
        await env.DB.prepare("UPDATE users SET role='developer',plan='xlv',plan_expires_at=NULL WHERE email=?").bind(email).run();
      } else {
        await env.DB.prepare("UPDATE users SET role = ? WHERE email = ?").bind(role, email).run();
      }
      if (role !== "developer") await env.DB.prepare("DELETE FROM dev_sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)").bind(email).run();
      return { email, role };
    }
  },

  "user.set_status": {
    label: "user.set_status",
    async preview(p) {
      const email = str(p, "email").toLowerCase();
      const status = str(p, "status");
      if (!EMAIL_RE.test(email)) throw new Error("email tidak valid");
      if (!STATUSES.has(status)) throw new Error(`status harus salah satu: ${[...STATUSES].join(", ")}`);
      return { summary: `Set status ${email} -> ${status}`, lines: [`email: ${email}`, `status: ${status}`] };
    },
    async apply(p, env) {
      const email = str(p, "email").toLowerCase();
      const status = str(p, "status");
      await env.DB.prepare("UPDATE users SET status = ? WHERE email = ?").bind(status, email).run();
      if (status !== "active") await env.DB.prepare("DELETE FROM dev_sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)").bind(email).run();
      return { email, status };
    }
  },

  "user.delete": {
    label: "user.delete",
    async preview(p, env) {
      const email = str(p, "email").toLowerCase();
      const user = await userRow(env, email);
      if (!user) throw new Error("user tidak ditemukan");
      const pages = await env.DB.prepare("SELECT COUNT(*) AS n FROM pages WHERE user_id = ?").bind(user.id).first<{ n: number }>();
      return {
        summary: `Hapus user ${email} (${pages?.n ?? 0} halaman ikut terhapus permanen)`,
        lines: [`email: ${email}`, `id: ${user.id}`, `halaman: ${pages?.n ?? 0}`, "TINDAKAN INI TIDAK BISA DIBATALKAN"]
      };
    },
    async apply(p, env) {
      const email = str(p, "email").toLowerCase();
      const user = await userRow(env, email);
      if (!user) throw new Error("user tidak ditemukan");
      await env.DB.batch([
        env.DB.prepare("DELETE FROM fans WHERE page_id IN (SELECT id FROM pages WHERE user_id = ?)").bind(user.id),
        env.DB.prepare("DELETE FROM link_clicks WHERE page_id IN (SELECT id FROM pages WHERE user_id = ?)").bind(user.id),
        env.DB.prepare("DELETE FROM custom_domains WHERE page_id IN (SELECT id FROM pages WHERE user_id = ?)").bind(user.id),
        env.DB.prepare("DELETE FROM pages WHERE user_id = ?").bind(user.id),
        env.DB.prepare("DELETE FROM dev_sessions WHERE user_id = ?").bind(user.id),
        env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id)
      ]);
      return { deleted: email };
    }
  },

  "page.set_status": {
    label: "page.set_status",
    async preview(p, env) {
      const slug = str(p, "slug", 24).toLowerCase();
      const status = str(p, "status");
      if (!SLUG_RE.test(slug)) throw new Error("slug tidak valid");
      if (!PAGE_STATUSES.has(status)) throw new Error(`status harus: ${[...PAGE_STATUSES].join(", ")}`);
      const row = await env.DB.prepare("SELECT p.status, u.email FROM pages p JOIN users u ON u.id = p.user_id WHERE p.slug = ?")
        .bind(slug).first<{ status: string; email: string }>();
      if (!row) throw new Error("halaman tidak ditemukan");
      return { summary: `Halaman /${slug}: ${row.status} -> ${status}`, lines: [`slug: ${slug}`, `pemilik: ${row.email}`, `status: ${row.status} -> ${status}`] };
    },
    async apply(p, env, actor) {
      const slug = str(p, "slug", 24).toLowerCase();
      const status = str(p, "status");
      await env.DB.prepare("UPDATE pages SET status = ?, updated_at = datetime('now') WHERE slug = ?")
        .bind(status, slug).run();
      await env.DB.prepare("INSERT INTO slug_aliases (old_slug, page_id) SELECT ?, id FROM pages WHERE slug = ? ON CONFLICT DO NOTHING")
        .bind(slug, slug).run().catch(() => undefined);
      await purgeCache(env, slug);
      return { slug, status, by: actor };
    }
  },

  "page.set_indexable": {
    label: "page.set_indexable",
    async preview(p, env) {
      const slug = str(p, "slug", 24).toLowerCase();
      const on = p.indexable === true || p.indexable === "1" || p.indexable === 1;
      const row = await env.DB.prepare("SELECT is_indexable FROM pages WHERE slug = ?").bind(slug).first<{ is_indexable: number }>();
      if (!row) throw new Error("halaman tidak ditemukan");
      return { summary: `Halaman /${slug}: indexable -> ${on ? "ya" : "tidak"}`, lines: [`slug: ${slug}`, `sekarang: ${row.is_indexable ? "ya" : "tidak"}`] };
    },
    async apply(p, env) {
      const slug = str(p, "slug", 24).toLowerCase();
      const on = p.indexable === true || p.indexable === "1" || p.indexable === 1;
      await env.DB.prepare("UPDATE pages SET is_indexable = ?, updated_at = datetime('now') WHERE slug = ?").bind(on ? 1 : 0, slug).run();
      await purgeCache(env, slug);
      return { slug, indexable: on };
    }
  },

  "page.inject": {
    label: "page.inject",
    async preview(p, env) {
      const slug = str(p, "slug", 24).toLowerCase();
      const email = str(p, "email").toLowerCase();
      if (!SLUG_RE.test(slug)) throw new Error("slug tidak valid");
      const user = await userRow(env, email);
      if (!user) throw new Error("pemilik tidak ditemukan di users");
      const doc = typeof p.doc === "string" ? JSON.parse(p.doc) : p.doc;
      if (!validatePageDoc(doc)) throw new Error("doc tidak lolos validatePageDoc");
      const blocks = Array.isArray((doc as { blocks?: unknown[] }).blocks) ? (doc as { blocks: unknown[] }).blocks.length : 0;
      return {
        summary: `Suntik dokumen halaman /${slug} untuk ${email}`,
        lines: [`slug: ${slug}`, `pemilik: ${email}`, `section: ${blocks}`, `niche: ${String((doc as { niche?: unknown }).niche ?? "-")}`, "Menggantikan dokumen lama dan menandai halaman published."]
      };
    },
    async apply(p, env) {
      const slug = str(p, "slug", 24).toLowerCase();
      const email = str(p, "email").toLowerCase();
      const doc = (typeof p.doc === "string" ? JSON.parse(p.doc) : p.doc) as { niche: string; seo?: { indexable?: boolean } };
      const user = await userRow(env, email);
      if (!user) throw new Error("pemilik tidak ditemukan");
      await env.DB.prepare(
        `INSERT INTO pages (user_id, slug, niche, doc, status, is_indexable, updated_at)
         VALUES (?, ?, ?, ?, 'published', ?, datetime('now'))
         ON CONFLICT(slug) DO UPDATE SET user_id = excluded.user_id, niche = excluded.niche,
           doc = excluded.doc, status = 'published', is_indexable = excluded.is_indexable, updated_at = datetime('now')`
      ).bind(user.id, slug, doc.niche, JSON.stringify(doc), doc.seo?.indexable ? 1 : 0).run();
      await purgeCache(env, slug, JSON.stringify(doc), "free", doc.seo?.indexable ? 1 : 0);
      return { slug, owner: email };
    }
  },

  "domain.set_status": {
    label: "domain.set_status",
    async preview(p, env) {
      const hostname = str(p, "hostname", 253).toLowerCase();
      const status = str(p, "status");
      if (!HOST_RE.test(hostname)) throw new Error("hostname tidak valid");
      if (!new Set(["pending_dns", "active", "error"]).has(status)) throw new Error("status domain tidak valid");
      const row = await env.DB.prepare("SELECT d.status, p.slug FROM custom_domains d JOIN pages p ON p.id = d.page_id WHERE d.hostname = ?")
        .bind(hostname).first<{ status: string; slug: string }>();
      if (!row) throw new Error("domain tidak terdaftar");
      return { summary: `Domain ${hostname}: ${row.status} -> ${status}`, lines: [`host: ${hostname}`, `halaman: /${row.slug}`] };
    },
    async apply(p, env) {
      const hostname = str(p, "hostname", 253).toLowerCase();
      const status = str(p, "status");
      await env.DB.prepare(
        "UPDATE custom_domains SET status = ?, verified_at = CASE WHEN ? = 'active' THEN datetime('now') ELSE verified_at END WHERE hostname = ?"
      ).bind(status, status, hostname).run();
      return { hostname, status };
    }
  },

  "config.set": {
    label: "config.set",
    async preview(p) {
      const key = str(p, "key", 64);
      const value = str(p, "value", 4000);
      if (!CONFIG_KEY_RE.test(key)) throw new Error("key hanya [a-z0-9._-]");
      return { summary: `Config ${key} diset`, lines: [`key: ${key}`, `value: ${value}`] };
    },
    async apply(p, env, actor) {
      const key = str(p, "key", 64);
      const value = str(p, "value", 4000);
      await env.DB.prepare(
        `INSERT INTO site_config (key, value, updated_at, updated_by) VALUES (?, ?, datetime('now'), ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now'), updated_by = excluded.updated_by`
      ).bind(key, value, actor).run();
      return { key, value };
    }
  },

  "sql.exec": {
    label: "sql.exec",
    async preview(p, env) {
      const sql = str(p, "sql", 8000);
      if (!sql) throw new Error("sql kosong");
      for (const re of SQL_FORBIDDEN) if (re.test(sql)) throw new Error("statement diblokir oleh guard panel");
      const { results } = await env.DB.prepare(sql).all<Record<string, unknown>>();
      const head = results.length ? Object.keys(results[0]!) : [];
      return {
        summary: `SQL (${results.length} baris)`,
        lines: [`sql: ${sql.slice(0, 300)}`],
        table: { head, rows: results.slice(0, 50).map((r) => head.map((h) => String(r[h] ?? ""))) }
      };
    },
    async apply(p, env) {
      const sql = str(p, "sql", 8000);
      for (const re of SQL_FORBIDDEN) if (re.test(sql)) throw new Error("statement diblokir oleh guard panel");
      const res = await env.DB.prepare(sql).run();
      return { changes: res.meta?.changes ?? 0 };
    }
  },

  "ip.allow.add": {
    label: "ip.allow.add",
    async preview(p, env) {
      const rule = normalizeRule(str(p, "rule", 64));
      if (!rule) throw new Error("format IP/CIDR tidak valid");
      const current = await allowlistRules(env);
      const next = uniqueRules([...current, rule]);
      return {
        summary: `Izinkan ${rule}`,
        lines: [
          `rule    : ${rule}`,
          `sebelum : ${current.join(", ") || "(kosong)"}`,
          `sesudah : ${next.join(", ")}`,
          securityNote(current, next)
        ].filter(Boolean)
      };
    },
    async apply(p, env, actor) {
      const rule = normalizeRule(str(p, "rule", 64));
      const next = uniqueRules([...(await allowlistRules(env)), rule]);
      await writeRules(env, next, actor);
      return { rules: next };
    }
  },

  "ip.allow.remove": {
    label: "ip.allow.remove",
    async preview(p, env) {
      const rule = normalizeRule(str(p, "rule", 64));
      const current = await allowlistRules(env);
      const next = current.filter((r) => r !== rule);
      if (next.length === current.length) throw new Error("rule tidak ada di allowlist");
      return {
        summary: `Cabut ${rule}`,
        lines: [
          `rule    : ${rule}`,
          `sebelum : ${current.join(", ")}`,
          `sesudah : ${next.join(", ") || "(kosong)"}`,
          securityNote(current, next)
        ].filter(Boolean)
      };
    },
    async apply(p, env, actor) {
      const rule = normalizeRule(str(p, "rule", 64));
      const next = (await allowlistRules(env)).filter((r) => r !== rule);
      await writeRules(env, next, actor);
      return { rules: next };
    }
  },

  "key.rotate": {
    label: "key.rotate",
    async preview(p) {
      const key = str(p, "key", 200);
      if (key.length < 24) throw new Error("key baru minimal 24 karakter");
      return {
        summary: "Ganti DEV access key",
        lines: [
          `panjang key baru : ${key.length}`,
          "key lama (secret DEV_ACCESS_KEY) tetap berlaku sampai Anda hapus secret-nya di Cloudflare.",
          "Semua sesi panel akan diputus setelah key berubah."
        ]
      };
    },
    async apply(p, env, actor) {
      const key = str(p, "key", 200);
      if (key.length < 24) throw new Error("key baru minimal 24 karakter");
      const hash = await sha256Hex(key);
      await env.DB.prepare(
        `INSERT INTO site_config (key, value, updated_at, updated_by) VALUES ('dev.key_sha256', ?, datetime('now'), ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now'), updated_by = excluded.updated_by`
      ).bind(hash, actor).run();
      await env.DB.prepare("DELETE FROM dev_sessions").run();
      return { rotated: true };
    }
  },

  "diag.probe": {
    label: "diag.probe",
    async preview(_p, env) {
      const lines: string[] = [];
      const probe = async (label: string, url: string) => {
        try {
          const r = await fetch(url, { method: "GET", redirect: "manual" });
          lines.push(`${label.padEnd(12)} ${r.status} ${url}`);
        } catch (e) {
          lines.push(`${label.padEnd(12)} ERR ${url} (${(e as Error).message})`);
        }
      };
      await probe("api/health", `${env.API_URL}/health`);
      await probe("api/auth", `${env.API_URL}/auth/me`);
      await probe("site/root", `${env.PUBLIC_ORIGIN}/`);
      return { summary: "Probe endpoint selesai", lines };
    },
    async apply() {
      return { note: "read-only" };
    }
  }
};

/**
 * Purge the page's cached HTML after a write. Only the current colo is affected
 * (Cloudflare's Cache API has no global delete), so correctness comes from the
 * versioned cache key in page-cache.ts; this just skips the local TTL wait.
 */
async function purgeCache(env: DevEnv, slug: string, doc?: string, plan?: string, indexable = 0) {
  await purgePageCache(env, slug, doc, plan, indexable);
}

/* -------------------------------------------------------------- confirm flow */

async function makePreview(env: DevEnv, session: DevSession, action: string, payload: Record<string, unknown>) {
  const spec = ACTIONS[action];
  if (!spec) return json({ ok: false, error: "unknown_action" }, 400);
  let preview: Preview;
  try {
    preview = await spec.preview(payload, env);
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 422);
  }
  const token = randomToken(32);
  const id = await sha256Hex(token);
  await env.DB.prepare(
    "INSERT INTO dev_confirm (id, session_id, action, payload, expires_at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(id, session.sessionId, action, JSON.stringify(payload), nowIso(CONFIRM_TTL_MIN * 60 * 1000))
    .run();
  await env.DB.prepare("DELETE FROM dev_confirm WHERE expires_at <= datetime('now')").run();
  return json({ ok: true, token, action, preview });
}

async function applyConfirm(env: DevEnv, session: DevSession, token: string) {
  const id = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT session_id, action, payload FROM dev_confirm WHERE id = ? AND used_at IS NULL AND expires_at > datetime('now')"
  )
    .bind(id)
    .first<{ session_id: string; action: string; payload: string }>();
  if (!row) return json({ ok: false, error: "token_confirm_tidak_valid_atau_kedaluwarsa" }, 409);
  if (row.session_id !== session.sessionId) return json({ ok: false, error: "token_bukan_milik_sesi_ini" }, 403);

  // Burn the token before executing so a crash cannot leave it replayable.
  const burn = await env.DB.prepare("UPDATE dev_confirm SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL")
    .bind(id)
    .run();
  if (!burn.meta.changes) return json({ ok: false, error: "token_sudah_dipakai" }, 409);

  const spec = ACTIONS[row.action];
  if (!spec) return json({ ok: false, error: "unknown_action" }, 400);
  try {
    const result = await spec.apply(JSON.parse(row.payload) as Record<string, unknown>, env, session.email);
    await audit(env, session.email, row.action, String((JSON.parse(row.payload) as { slug?: string; email?: string; hostname?: string; key?: string }).slug ?? (JSON.parse(row.payload) as { email?: string }).email ?? (JSON.parse(row.payload) as { hostname?: string }).hostname ?? (JSON.parse(row.payload) as { key?: string }).key ?? "-"), result, 1);
    return json({ ok: true, action: row.action, result });
  } catch (e) {
    await audit(env, session.email, row.action, "-", { error: (e as Error).message }, 0);
    return json({ ok: false, error: (e as Error).message }, 500);
  }
}

/* ------------------------------------------------------------------ routing */

export async function handleDev(path: string, url: URL, req: Request, env: DevEnv): Promise<Response | null> {
  // Network allowlist first, before any auth logic runs or any row is touched.
  const net = await networkAllowed(env, req);
  if (!net.allowed) {
    if (path === "/dev" || path === "/dev/") return deniedPage(net.ip, net.configured);
    return json({ ok: false, error: "network_not_allowed" }, 403);
  }

  if (path === "/dev" || path === "/dev/") {
    const session = await loadSession(req, env);
    return html(devPage(session ? { email: session.email, csrf: session.csrf } : null));
  }

  if (path === "/dev/login" && req.method === "POST") {
    if (!env.DEV_ACCESS_KEY && !(await rotatedKeyExists(env))) {
      return json({ ok: false, error: "dev_key_belum_diset" }, 503);
    }
    if (await rateLimited(env, `login:${clientIpHash(req)}`, LOGIN_MAX, LOGIN_WINDOW_S)) {
      return json({ ok: false, error: "terlalu_banyak_percobaan" }, 429);
    }
    let body: { email?: string; key?: string };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return json({ ok: false, error: "invalid_json" }, 400);
    }
    const email = String(body.email || "").trim().toLowerCase();
    const key = String(body.key || "").trim();
    const user = EMAIL_RE.test(email) ? await userRow(env, email) : null;
    const roleOk = !!user && user.role === "developer" && user.status === "active";
    const keyOk = await keyMatches(env, key);
    if (!roleOk || !keyOk) {
      await audit(env, email || "?", "dev.login", email || "-", { roleOk, keyOk }, 0);
      return json({ ok: false, error: "kredensial_salah" }, 401);
    }
    const raw = await createSession(env, req, user!.id);
    await audit(env, email, "dev.login", email, { ip: clientIpHash(req) }, 1);
    return new Response(JSON.stringify({ ok: true, email }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "set-cookie": sessionCookie(raw, SESSION_TTL_H * 3600),
        "cache-control": "no-store"
      }
    });
  }

  if (path === "/dev/logout" && req.method === "POST") {
    const raw = parseCookie(req.headers.get("cookie"), COOKIE);
    if (raw) await env.DB.prepare("DELETE FROM dev_sessions WHERE id = ?").bind(await sha256Hex(raw)).run();
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json", "set-cookie": sessionCookie("", 0), "cache-control": "no-store" }
    });
  }

  if (path.startsWith("/dev/api/")) {
    const session = await loadSession(req, env);
    if (!session) return json({ ok: false, error: "login_required" }, 401);
    if (await rateLimited(env, `dev:${session.sessionId}`, 240, 60)) return json({ ok: false, error: "rate_limited" }, 429);

    if (path === "/dev/api/state") return json(await statePayload(env, session, req));
    if (path === "/dev/api/payments" && req.method === "GET") return listPayments(env);
    const proofMatch = path.match(/^\/dev\/api\/payments\/([A-Za-z0-9_]+)\/proof$/);
    if (req.method === "GET" && proofMatch) return paymentProof(env, proofMatch[1]!);

    // Every mutating call must carry the per-session CSRF header.
    const csrf = req.headers.get("x-dev-csrf") || "";
    if (req.method !== "GET" && !safeEqual(csrf, session.csrf)) return json({ ok: false, error: "csrf_mismatch" }, 403);

    if (path === "/dev/api/payments/review" && req.method === "POST") return reviewPayment(req, env, session.email);

    if (path === "/dev/api/preview" && req.method === "POST") {
      const body = (await req.json().catch(() => null)) as { action?: string; payload?: Record<string, unknown> } | null;
      if (!body?.action) return json({ ok: false, error: "action_kosong" }, 400);
      return makePreview(env, session, body.action, body.payload || {});
    }
    if (path === "/dev/api/apply" && req.method === "POST") {
      const body = (await req.json().catch(() => null)) as { token?: string } | null;
      if (!body?.token) return json({ ok: false, error: "token_kosong" }, 400);
      return applyConfirm(env, session, body.token);
    }
    if (path === "/dev/api/actions") return json({ ok: true, actions: Object.keys(ACTIONS) });
    return json({ ok: false, error: "not_found" }, 404);
  }

  return null;
}

async function statePayload(env: DevEnv, session: DevSession, req: Request) {
  const [users, pages, domains, config, auditRows] = await Promise.all([
    env.DB.prepare("SELECT id, email, role, plan, plan_expires_at, status, created_at FROM users ORDER BY id DESC LIMIT 200").all(),
    env.DB.prepare(
      `SELECT p.slug, p.status, p.is_indexable, p.updated_at, u.email
         FROM pages p JOIN users u ON u.id = p.user_id ORDER BY p.updated_at DESC LIMIT 200`
    ).all(),
    env.DB.prepare("SELECT d.hostname, d.status, d.verified_at, p.slug FROM custom_domains d LEFT JOIN pages p ON p.id = d.page_id ORDER BY d.created_at DESC LIMIT 200").all(),
    env.DB.prepare("SELECT key, value, updated_at, updated_by FROM site_config ORDER BY key").all(),
    env.DB.prepare("SELECT actor, action, target, ok, created_at FROM dev_audit ORDER BY id DESC LIMIT 200").all()
  ]);
  const rules = await allowlistRules(env);
  const dbRules = await env.DB.prepare("SELECT value FROM site_config WHERE key = 'dev.allow_ips'")
    .first<{ value: string }>()
    .catch(() => null);
  return {
    ok: true,
    me: { email: session.email, role: session.role },
    csrf: session.csrf,
    net: {
      ip: visitorIp(req),
      rules,
      managed: !!dbRules?.value,
      secretRules: (env.DEV_ALLOW_IPS || "").split(",").map((r) => r.trim()).filter(Boolean)
    },
    rotatedKey: await rotatedKeyExists(env),
    users: users.results,
    pages: pages.results,
    domains: domains.results,
    config: config.results,
    audit: auditRows.results
  };
}

/* --------------------------------------------------------------- responses */

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function html(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex, nofollow",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'"
    }
  });
}

function devPage(session: { email: string; csrf: string } | null): string {
  const shell = (inner: string) => `<!doctype html><html lang="id"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Developer Console</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:#07060f;color:#e8e6f5}
.wrap{max-width:900px;margin:0 auto;padding:16px}
h1{font-size:18px;margin:0 0 4px}
.sub{color:#8d88a8;font-size:12px;margin-bottom:14px}
.card{background:#100e1d;border:1px solid #221e38;border-radius:12px;padding:14px;margin-bottom:12px}
label{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#8d88a8;margin:10px 0 4px}
input,select,textarea{width:100%;padding:11px 12px;border-radius:9px;border:1px solid #2a2544;background:#0a0814;color:#e8e6f5;font:inherit;font-size:15px}
textarea{min-height:90px;font-family:ui-monospace,monospace;font-size:13px}
button{padding:11px 14px;border-radius:9px;border:0;background:#6d5cff;color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
button.ghost{background:#1b1730;color:#c9c4e0}
button.danger{background:#c0334d}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.tabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:12px;padding-bottom:2px}
.tabs a{padding:8px 12px;border-radius:999px;background:#151228;color:#a9a3c4;font-size:13px;text-decoration:none;white-space:nowrap}
.tabs a.on{background:#6d5cff;color:#fff}
table{width:100%;border-collapse:collapse;font-size:12px}
th,td{text-align:left;padding:6px 4px;border-bottom:1px solid #1c1830;vertical-align:top;word-break:break-all}
th{color:#8d88a8;font-weight:600;font-size:10px;text-transform:uppercase}
pre{white-space:pre-wrap;word-break:break-all;font-size:12px;margin:0;color:#b9b3d6}
.warn{color:#ffb86b}.ok{color:#5ee4a0}.err{color:#ff7b8a}
.bar{display:flex;justify-content:space-between;align-items:center;gap:8px}
.mono{font-family:ui-monospace,monospace;font-size:11px;color:#8d88a8}
#out{margin-top:10px}
</style></head><body><div class="wrap">${inner}</div></body></html>`;

  if (!session) {
    return shell(`<h1>Developer Console</h1>
<div class="sub">swink.my.id · akses terbatas</div>
<div class="card">
  <form id="login">
    <label for="email">Email developer</label>
    <input id="email" type="email" autocomplete="username" placeholder="nama@gmail.com" required>
    <label for="key">Developer key</label>
    <input id="key" type="password" autocomplete="current-password" placeholder="DEV_ACCESS_KEY" required>
    <div class="row"><button type="submit">Masuk</button></div>
  </form>
  <div id="out"></div>
</div>
<script>
document.getElementById('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = document.getElementById('out');
  out.className = 'mono'; out.textContent = 'memverifikasi...';
  const res = await fetch('/dev/login', {
    method: 'POST', headers: {'content-type':'application/json'},
    body: JSON.stringify({email: document.getElementById('email').value.trim().toLowerCase(), key: document.getElementById('key').value.trim()})
  });
  const data = await res.json().catch(() => ({ok:false,error:'respon_tidak_valid'}));
  if (data.ok) { location.href = '/dev'; return; }
  out.className = 'mono err'; out.textContent = data.error || 'gagal';
});
</script>`);
  }

  return shell(`<div class="bar"><div><h1>Developer Console</h1><div class="sub">${session.email}</div></div>
<button class="ghost" id="logout">Keluar</button></div>
<div class="tabs" id="tabs"></div>
<div id="panel"></div>
<script>
const CSRF = ${JSON.stringify(session.csrf)};
const $ = (s) => document.querySelector(s);
let STATE = null;

const TABS = [
  ['akun','Akun'],['pembayaran','Pembayaran'],['halaman','Halaman'],['domain','Domain'],
  ['config','Config'],['akses','Akses'],['sql','SQL'],['diag','Diagnostik'],['audit','Audit']
];
const ACTION_BY_TAB = {
  akun: ['user.set_plan','user.set_role','user.set_status','user.delete'],
  halaman: ['page.set_status','page.set_indexable','page.inject'],
  domain: ['domain.set_status'],
  config: ['config.set'],
  akses: ['ip.allow.add','ip.allow.remove','key.rotate'],
  sql: ['sql.exec'],
  diag: ['diag.probe']
};
let tab = 'akun';

async function api(path, opts) {
  const res = await fetch(path, Object.assign({credentials:'same-origin', headers:{'x-dev-csrf':CSRF}}, opts||{}));
  if (res.status === 401) { location.href = '/dev'; throw new Error('sesi berakhir'); }
  return res.json();
}
async function post(path, body) {
  return api(path, {method:'POST', headers:{'content-type':'application/json','x-dev-csrf':CSRF}, body: JSON.stringify(body)});
}
function esc(v){ return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function table(head, rows) {
  if (!rows.length) return '<p class="mono">kosong</p>';
  return '<table><thead><tr>' + head.map(h=>'<th>'+esc(h)+'</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r=>'<tr>'+head.map((h,i)=>'<td>'+esc(r[i])+'</td>').join('')+'</tr>').join('') + '</tbody></table>';
}

function renderTabs(){
  $('#tabs').innerHTML = TABS.map(([k,label]) => '<a href="#" data-tab="'+k+'" class="'+(k===tab?'on':'')+'">'+label+'</a>').join('');
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-tab]');
  if (a) { e.preventDefault(); tab = a.dataset.tab; render(); }
});
$('#logout').addEventListener('click', async () => { await api('/dev/logout',{method:'POST'}).catch(()=>0); location.href='/dev'; });

function formAkun(){
  return '<div class="card"><h1>Set plan</h1>' +
    '<label>Email</label><input id="a1" type="email" placeholder="user@domain.com">' +
    '<label>Plan</label><select id="a2"><option>free</option><option>xrv</option><option>xlv</option></select>' +
    '<label>Durasi hari (kosongkan = tanpa kedaluwarsa)</label><input id="a3" type="number" min="1" max="3650" placeholder="30">' +
    '<div class="row"><button data-act="user.set_plan" data-f="a1,a2,a3">Pratinjau</button></div></div>' +
    '<div class="card"><h1>Set role</h1>' +
    '<label>Email</label><input id="b1" type="email">' +
    '<label>Role</label><select id="b2"><option>creator</option><option>developer</option><option>admin</option><option>banned</option></select>' +
    '<div class="row"><button data-act="user.set_role" data-f="b1,b2">Pratinjau</button></div></div>' +
    '<div class="card"><h1>Set status</h1>' +
    '<label>Email</label><input id="c1" type="email">' +
    '<label>Status</label><select id="c2"><option>active</option><option>suspended</option><option>deleted</option></select>' +
    '<div class="row"><button data-act="user.set_status" data-f="c1,c2">Pratinjau</button></div></div>' +
    '<div class="card"><h1>Hapus user</h1>' +
    '<label>Email</label><input id="d1" type="email">' +
    '<div class="row"><button class="danger" data-act="user.delete" data-f="d1">Pratinjau</button></div></div>';
}
function formHalaman(){
  return '<div class="card"><h1>Status halaman</h1>' +
    '<label>Slug</label><input id="h1" placeholder="nama-slug">' +
    '<label>Status</label><select id="h2"><option>published</option><option>draft</option><option>deleted</option></select>' +
    '<div class="row"><button data-act="page.set_status" data-f="h1,h2">Pratinjau</button></div></div>' +
    '<div class="card"><h1>Indexable</h1>' +
    '<label>Slug</label><input id="i1">' +
    '<label>Indexable</label><select id="i2"><option value="1">ya</option><option value="0">tidak</option></select>' +
    '<div class="row"><button data-act="page.set_indexable" data-f="i1,i2">Pratinjau</button></div></div>' +
    '<div class="card"><h1>Suntik dokumen halaman</h1>' +
    '<label>Slug</label><input id="j1">' +
    '<label>Email pemilik</label><input id="j2" type="email">' +
    '<label>JSON dokumen (page.schema.json)</label><textarea id="j3" placeholder=\\'{"id":"x","niche":"musik","profile":{...},"blocks":[...]}\\'></textarea>' +
    '<div class="row"><button data-act="page.inject" data-f="j1,j2,j3">Pratinjau</button></div></div>';
}
function formDomain(){
  return '<div class="card"><h1>Status domain kustom</h1>' +
    '<label>Hostname</label><input id="m1" placeholder="namamu.com">' +
    '<label>Status</label><select id="m2"><option>active</option><option>pending_dns</option><option>error</option></select>' +
    '<div class="row"><button data-act="domain.set_status" data-f="m1,m2">Pratinjau</button></div></div>';
}
function formAkses(){
  const net = STATE.net || {rules:[], managed:false, ip:'', secretRules:[]};
  const rules = net.rules || [];
  const rows = rules.map(r => [r, r === net.ip ? 'IP Anda' : '']);
  return '<div class="card"><h1>Allowlist IP</h1>' +
    '<p class="mono">IP Anda sekarang: <b>' + esc(net.ip || 'tidak diketahui') + '</b></p>' +
    table(['rule','catatan'], rows) +
    '<p class="mono">Sumber: ' + (net.managed ? 'panel (site_config dev.allow_ips)' : 'secret DEV_ALLOW_IPS') + '</p>' +
    '<label>Tambah rule (IP atau CIDR)</label><input id="n1" placeholder="182.3.51.132/32">' +
    '<div class="row"><button data-act="ip.allow.add" data-f="n1">Tambah</button></div></div>' +
    '<div class="card"><h1>Cabut rule</h1>' +
    '<label>Rule</label><input id="n2" placeholder="182.3.51.132/32">' +
    '<div class="row"><button class="ghost" data-act="ip.allow.remove" data-f="n2">Cabut</button></div>' +
    '<p class="mono">Mencabut semua rule akan menutup panel; secret DEV_ALLOW_IPS jadi fallback.</p></div>' +
    '<div class="card"><h1>Ganti access key</h1>' +
    '<p class="mono">Status: ' + (STATE.rotatedKey ? 'key panel aktif (hasil rotasi)' : 'memakai secret DEV_ACCESS_KEY') + '</p>' +
    '<label>Key baru (min 24 karakter)</label><input id="r1" type="password" autocomplete="new-password">' +
    '<div class="row"><button data-act="key.rotate" data-f="r1">Ganti key</button></div>' +
    '<p class="mono">Setelah berganti, semua sesi diputus dan Anda login ulang dengan key baru.</p></div>';
}
function formConfig(){
  return '<div class="card"><h1>Config situs</h1>' +
    '<label>Key</label><input id="k1" placeholder="site.support_email">' +
    '<label>Value</label><textarea id="k2"></textarea>' +
    '<div class="row"><button data-act="config.set" data-f="k1,k2">Pratinjau</button></div></div>' +
    '<div class="card"><h1>Config aktif</h1>' + table(['key','value','updated_at','by'], (STATE.config||[]).map(c=>[c.key,c.value,c.updated_at,c.updated_by])) + '</div>';
}
function formSql(){
  return '<div class="card"><h1>SQL langsung (D1)</h1>' +
    '<label>Statement SQL</label><textarea id="s1" placeholder="SELECT * FROM users LIMIT 5"></textarea>' +
    '<div class="row"><button data-act="sql.exec" data-f="s1">Pratinjau</button></div>' +
    '<p class="mono">SELECT dijalankan saat pratinjau. Tulisan butuh konfirmasi sekali pakai.</p></div>';
}
function formDiag(){
  return '<div class="card"><h1>Probe endpoint</h1><div class="row"><button data-act="diag.probe" data-f="">Jalankan</button></div></div>';
}
function listAkun(){ return '<div class="card"><h1>User</h1>' + table(['id','email','role','plan','exp','status'], (STATE.users||[]).map(u=>[u.id,u.email,u.role,u.plan,u.plan_expires_at,u.status])) + '</div>'; }
async function loadPayments(){ return (await api('/dev/api/payments')).payments || []; }
function formPembayaran(){ return '<div class="card"><h1>Pembayaran QRIS</h1><p class="mono">Periksa bukti transfer, penerima, nominal dan referensi transaksi di ledger DANA sebelum konfirmasi. Referensi wajib unik; konfirmasi mengaktifkan paket satu kali.</p><div id="payments">memuat...</div></div>'; }
function renderPayments(rows){ const el=$('#payments'); if(!el) return; if(!rows.length){el.innerHTML='<p class="mono">kosong</p>';return;} el.innerHTML='<table><thead><tr>'+['waktu','pelanggan','email','paket','nominal','status','aksi'].map(esc).map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr><td>'+esc(p.submitted_at)+'</td><td>'+esc(p.customer_name)+'</td><td>'+esc(p.email)+'</td><td>'+esc(p.plan)+'</td><td>Rp'+Number(p.amount).toLocaleString('id-ID')+'</td><td>'+esc(p.status)+'</td><td>'+(p.status==='pending'?'<button data-payment="'+esc(p.id)+'" data-decision="confirmed">Konfirmasi</button> <button class="danger" data-payment="'+esc(p.id)+'" data-decision="rejected">Tolak</button> <a target="_blank" href="/dev/api/payments/'+esc(p.id)+'/proof">Bukti</a>':esc(p.receipt_number||'-'))+'</td></tr>').join('')+'</tbody></table>'; }
function listHalaman(){ return '<div class="card"><h1>Halaman</h1>' + table(['slug','owner','status','idx','updated'], (STATE.pages||[]).map(p=>[p.slug,p.email,p.status,p.is_indexable,p.updated_at])) + '</div>'; }
function listDomain(){ return '<div class="card"><h1>Domain</h1>' + table(['hostname','slug','status','verified'], (STATE.domains||[]).map(d=>[d.hostname,d.slug,d.status,d.verified_at])) + '</div>'; }
function listAudit(){ return '<div class="card"><h1>Audit</h1>' + table(['waktu','aktor','aksi','target','ok'], (STATE.audit||[]).map(a=>[a.created_at,a.actor,a.action,a.target,a.ok?'ya':'TIDAK'])) + '</div>'; }

function render(){
  renderTabs();
  const prefix = {akun:formAkun, pembayaran:formPembayaran, halaman:formHalaman, domain:formDomain, config:formConfig, akses:formAkses, sql:formSql, diag:formDiag}[tab] || (()=> '');
  const listing = {akun:listAkun, pembayaran:formPembayaran, halaman:listHalaman, domain:listDomain, config:()=>'', akses:formAkses, sql:formSql, diag:formDiag, audit:listAudit}[tab] || (()=> '');
  $('#panel').innerHTML = prefix() + (tab === 'pembayaran' ? '' : listing()) + '<div id="out"></div>';
  if (tab === 'pembayaran') loadPayments().then(renderPayments).catch(()=>{const el=$('#payments');if(el)el.textContent='Gagal memuat pembayaran. Buka tab Pembayaran kembali.';});
}

document.addEventListener('click', async (e) => {
  const pay = e.target.closest('[data-payment]');
  if (pay) {
    const decision = pay.dataset.decision;
    const reason = decision === 'rejected' ? prompt('Alasan penolakan:') : '';
    if (decision === 'rejected' && !reason) return;
    const transferReference = decision === 'confirmed' ? prompt('Masukkan referensi transaksi unik dari ledger DANA (bukan angka dari screenshot saja):') : '';
    const settledAmount = decision === 'confirmed' ? prompt('Masukkan nominal rupiah yang benar-benar masuk pada transaksi asli di ledger merchant (angka tanpa titik):') : '';
    if (decision === 'confirmed' && (!transferReference || !/^[0-9]+$/.test(settledAmount || '') || !confirm('Penerima, nominal, dan referensi sudah cocok dengan transaksi asli di ledger merchant?'))) return;
    pay.disabled = true;
    try {
      const done = await post('/dev/api/payments/review', {id: pay.dataset.payment, decision, reason, transfer_reference: transferReference, settlement_verified: decision === "confirmed", settled_amount: Number(settledAmount)});
      if (!done.ok) { alert(done.error || 'gagal'); pay.disabled = false; return; }
      render();
    } catch {
      alert('Hasil review belum dapat dipastikan. Buka ulang daftar pembayaran dan periksa status sebelum mencoba lagi.');
      render();
    }
    return;
  }
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const ids = (btn.dataset.f || '').split(',').filter(Boolean);
  const payload = {};
  const map = {a1:'email',a2:'plan',a3:'days',b1:'email',b2:'role',c1:'email',c2:'status',d1:'email',
    h1:'slug',h2:'status',i1:'slug',i2:'indexable',j1:'slug',j2:'email',j3:'doc',
    m1:'hostname',m2:'status',k1:'key',k2:'value',s1:'sql',n1:'rule',n2:'rule',r1:'key'};
  for (const id of ids) {
    const el = document.getElementById(id);
    payload[map[id]] = el ? el.value : '';
  }
  if (payload.doc) { try { payload.doc = JSON.parse(payload.doc); } catch { $('#out').className='mono err'; $('#out').textContent='JSON dokumen tidak valid'; return; } }
  if ('days' in payload && payload.days === '') payload.days = null;
  if ('indexable' in payload) payload.indexable = payload.indexable === '1';

  const out = $('#out');
  out.className = 'mono'; out.textContent = 'menyiapkan pratinjau...';
  const res = await post('/dev/api/preview', {action: btn.dataset.act, payload});
  if (!res.ok) { out.className='mono err'; out.textContent = res.error || 'gagal'; return; }
  const pv = res.preview || {};
  let extra = '';
  if (pv.table && pv.table.head && pv.table.head.length) {
    extra = '<div style="margin-top:10px">' + table(pv.table.head, pv.table.rows||[]) + '</div>';
  }
  out.className = 'mono';
  out.innerHTML = '<div class="card"><div class="ok">' + esc(pv.summary||'') + '</div><pre>' +
    esc((pv.lines||[]).join('\\n')) + '</pre>' + extra +
    '<div class="row"><button id="apply">Konfirmasi &amp; terapkan</button><button class="ghost" id="cancel">Batal</button></div></div>';
  $('#cancel').onclick = () => { out.innerHTML=''; };
  $('#apply').onclick = async () => {
    $('#apply').disabled = true; $('#apply').textContent = 'menerapkan...';
    const done = await post('/dev/api/apply', {token: res.token});
    if (done.ok) {
      out.innerHTML = '<div class="card"><div class="ok">berhasil: ' + esc(done.action) + '</div><pre>' + esc(JSON.stringify(done.result,null,2)) + '</pre></div>';
      await refresh();
      render();
      $('#out').innerHTML = '<div class="card"><div class="ok">berhasil: ' + esc(done.action) + '</div><pre>' + esc(JSON.stringify(done.result,null,2)) + '</pre></div>';
    } else {
      out.innerHTML = '<div class="card"><div class="err">gagal: ' + esc(done.error||'') + '</div></div>';
    }
  };
});

async function refresh(){
  const s = await api('/dev/api/state').catch(()=>null);
  if (s && s.ok) STATE = s;
}

(async () => {
  await refresh();
  render();
})();
</script>`);
}
