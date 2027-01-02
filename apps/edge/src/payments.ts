import { PLAN_PRICES } from "../../../packages/blocks/src/index.js";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

const PLAN_AMOUNTS: Record<string, number> = PLAN_PRICES;

export interface PaymentEnv { DB: D1Database; ASSETS: R2Bucket }

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
async function hash(value: string | ArrayBuffer): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", typeof value === "string" ? new TextEncoder().encode(value) : value);
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}
function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export interface PaymentUser { id: number; email: string }
function proofMatches(bytes: Uint8Array, type: string): boolean {
  if (type === "image/png") return bytes.length>=8 && [137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n);
  if (type === "image/jpeg") return bytes.length>=4 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  const text = new TextDecoder();
  if (type === "image/webp") return bytes.length>=12 && text.decode(bytes.slice(0,4))==="RIFF" && text.decode(bytes.slice(8,12))==="WEBP";
  if (type === "application/pdf") return bytes.length>=5 && text.decode(bytes.slice(0,5))==="%PDF-";
  return false;
}
async function boundedForm(req: Request): Promise<FormData | null> {
  const limit = MAX_PROOF_BYTES + 100_000;
  if (!req.body) return null;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) { await reader.cancel(); throw new RangeError("proof_too_large"); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset=0;
    for (const c of chunks) { bytes.set(c,offset); offset+=c.length; }
    return await new Response(bytes,{headers:{"content-type":req.headers.get("content-type")||""}}).formData().catch(()=>null);
  } finally { reader.releaseLock(); }
}
export async function createPayment(req: Request, env: PaymentEnv, user: PaymentUser): Promise<Response> {
  const length = Number(req.headers.get("content-length") || 0);
  if (length > MAX_PROOF_BYTES + 100_000) return json({ ok: false, error: "proof_too_large" }, 413);
  let form: FormData | null;
  try { form = await boundedForm(req); } catch { return json({ok:false,error:"proof_too_large"},413); }
  if (!form) return json({ ok: false, error: "invalid_form" }, 400);
  const email = clean(form.get("email"), 160).toLowerCase();
  const customerName = clean(form.get("customer_name"), 100);
  const plan = clean(form.get("plan"), 3);
  const amount = Number(clean(form.get("amount"), 10));
  const proof = form.get("proof") as any;
  if (!/^\S+@\S+\.\S+$/.test(email) || email !== user.email || !customerName || !PLAN_AMOUNTS[plan] || amount !== PLAN_AMOUNTS[plan] || !proof || typeof proof.arrayBuffer !== "function") {
    return json({ ok: false, error: "data_pembayaran_tidak_valid" }, 400);
  }
  if (!ALLOWED_TYPES.has(proof.type) || proof.size < 1 || proof.size > MAX_PROOF_BYTES) return json({ ok: false, error: "format_bukti_tidak_valid" }, 415);
  const data = await proof.arrayBuffer() as ArrayBuffer;
  if (!proofMatches(new Uint8Array(data),proof.type)) return json({ok:false,error:"format_bukti_tidak_valid"},415);
  const proofHash = await hash(data);
  if (await env.DB.prepare("SELECT 1 AS used FROM payment_orders WHERE proof_sha256=?").bind(proofHash).first()) return json({ok:false,error:"proof_already_submitted"},409);
  const paymentId = id("pay");
  const accessToken = id("access");
  const proofKey = `payments/${paymentId}/proof`;
  await env.ASSETS.put(proofKey, data, { httpMetadata: { contentType: proof.type } });
  try {
    const result = await env.DB.prepare(`INSERT INTO payment_orders (id,access_token_hash,email,customer_name,plan,amount,proof_key,proof_content_type,user_id,proof_sha256)
      SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND email=? AND google_sub IS NOT NULL AND status='active')`)
      .bind(paymentId,await hash(accessToken),email,customerName,plan,amount,proofKey,proof.type,user.id,proofHash,user.id,email).run();
    if (!result.meta.changes) {
      await env.ASSETS.delete(proofKey).catch(()=>undefined);
      return json({ok:false,error:"account_not_verified"},403);
    }
  } catch {
    // A duplicate insert races safely; only delete OUR object if the order
    // demonstrably did not commit. Preserve it for reconciliation if uncertain.
    try {
      const committed = await env.DB.prepare("SELECT id FROM payment_orders WHERE id=?").bind(paymentId).first();
      if (!committed) {
        await env.ASSETS.delete(proofKey).catch(()=>undefined);
        const duplicate = await env.DB.prepare("SELECT id FROM payment_orders WHERE proof_sha256=?").bind(proofHash).first();
        return json({ok:false,error:duplicate?"proof_already_submitted":"payment_create_failed"},duplicate?409:502);
      }
    } catch { return json({ok:false,error:"payment_create_uncertain"},502); }
  }
  return json({ ok: true, payment_id: paymentId, status: "pending", message: "Bukti diterima. Aktivasi dan struk menunggu konfirmasi manual." }, 201);
}

export async function paymentStatus(idValue: string, env: PaymentEnv, user: PaymentUser): Promise<Response> {
  const row = await env.DB.prepare("SELECT id, plan, amount, status, submitted_at, reviewed_at, rejection_reason, receipt_number FROM payment_orders WHERE id = ? AND user_id = ? AND email = ?")
    .bind(idValue, user.id, user.email).first();
  if (!row) return json({ ok: false, error: "payment_not_found" }, 404);
  return json({ ok: true, payment: row });
}

export async function listOwnPayments(env: PaymentEnv, user: PaymentUser): Promise<Response> {
  const rows = await env.DB.prepare("SELECT id,plan,amount,status,submitted_at,reviewed_at,rejection_reason,receipt_number FROM payment_orders WHERE user_id=? AND email=? ORDER BY submitted_at DESC,id DESC LIMIT 100")
    .bind(user.id,user.email).all();
  return json({ok:true,payments:rows.results});
}

export async function listPayments(env: PaymentEnv): Promise<Response> {
  const rows = await env.DB.prepare("SELECT id, email, customer_name, plan, amount, status, submitted_at, reviewed_at, rejection_reason, receipt_number, transfer_reference FROM payment_orders ORDER BY submitted_at DESC LIMIT 200").all();
  return json({ ok: true, payments: rows.results });
}

export async function paymentProof(env: PaymentEnv, idValue: string): Promise<Response> {
  const row = await env.DB.prepare("SELECT proof_key, proof_content_type FROM payment_orders WHERE id = ?").bind(idValue).first<{ proof_key: string; proof_content_type: string }>();
  if (!row || !row.proof_key.startsWith(`payments/${idValue}/`)) return new Response("Bukti tidak ditemukan", { status: 404 });
  const object = await env.ASSETS.get(row.proof_key);
  if (!object) return new Response("Bukti tidak ditemukan", { status: 404 });
  return new Response(object.body, { headers: { "content-type": row.proof_content_type, "cache-control": "private, no-store", "content-disposition": "attachment", "x-content-type-options": "nosniff" } });
}

function transferRef(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const ref = value.normalize("NFKC").trim().toUpperCase().replace(/[\s-]+/g,"");
  return /^[A-Z0-9]{6,120}$/.test(ref) ? ref : null;
}
export async function reviewPayment(req: Request, env: PaymentEnv, reviewer: string): Promise<Response> {
  const body = await req.json().catch(() => null) as { id?: string; decision?: string; reason?: string; transfer_reference?: string; settlement_verified?: boolean; settled_amount?: number } | null;
  if (typeof body?.id !== "string" || !["confirmed", "rejected"].includes(body.decision || "")) return json({ ok: false, error: "review_tidak_valid" }, 400);
  const confirmed = body.decision === "confirmed";
  const reference = confirmed ? transferRef(body.transfer_reference) : null;
  if (confirmed && !reference) return json({ok:false,error:"verified_transfer_reference_required"},422);
  const payment = await env.DB.prepare("SELECT email,plan,amount,user_id,proof_key FROM payment_orders WHERE id=? AND status='pending'")
    .bind(body.id).first<{email:string;plan:string;amount:number;user_id:number|null;proof_key:string}>();
  if (!payment) return json({ok:false,error:"payment_sudah_direview_atau_tidak_ditemukan"},409);
  let account: {id:number;plan:string;plan_expires_at:string|null}|null = null;
  if (confirmed) {
    if (body.settlement_verified !== true || body.settled_amount !== payment.amount) return json({ok:false,error:"verified_settlement_amount_required"},422);
    if (PLAN_AMOUNTS[payment.plan] !== payment.amount) return json({ok:false,error:"payment_amount_mismatch"},409);
    if (!payment.proof_key.startsWith(`payments/${body.id}/`) || !await env.ASSETS.head(payment.proof_key)) return json({ok:false,error:"payment_proof_missing"},409);
    account = await env.DB.prepare("SELECT id,plan,plan_expires_at FROM users WHERE email=? AND google_sub IS NOT NULL AND status='active' AND (? IS NULL OR id=?)")
      .bind(payment.email,payment.user_id,payment.user_id).first<{id:number;plan:string;plan_expires_at:string|null}>();
    if (!account) return json({ok:false,error:"verified_account_required"},409);
    if (await env.DB.prepare("SELECT 1 AS used FROM payment_orders WHERE transfer_reference=?").bind(reference).first()) return json({ok:false,error:"transfer_reference_already_used"},409);
  }
  const claim = crypto.randomUUID();
  const receipt = confirmed ? `SW-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${body.id.slice(-12).toUpperCase()}` : null;
  // Do not replace an active lifetime grant or downgrade an active XLV.
  // A paid lower-tier order in that case needs an explicit operator decision.
  const review = confirmed
    ? env.DB.prepare(`UPDATE payment_orders SET status='confirmed',reviewed_at=datetime('now'),reviewed_by=?,receipt_number=?,review_token=?,transfer_reference=?,user_id=?,
        review_from_plan=(SELECT plan FROM users WHERE id=?)
        WHERE id=? AND status='pending' AND (user_id IS NULL OR user_id=?)
        AND EXISTS(SELECT 1 FROM users u WHERE id=? AND u.email=payment_orders.email AND google_sub IS NOT NULL AND status='active'
          AND NOT (u.plan IN ('xrv','xlv') AND (u.plan_expires_at IS NULL OR u.plan_expires_at=''))
          AND NOT (u.plan='xlv' AND payment_orders.plan='xrv' AND julianday(u.plan_expires_at)>julianday('now')))`)
      .bind(reviewer,receipt,claim,reference,account!.id,account!.id,body.id,account!.id,account!.id)
    : env.DB.prepare("UPDATE payment_orders SET status='rejected',reviewed_at=datetime('now'),reviewed_by=?,rejection_reason=?,review_token=? WHERE id=? AND status='pending'")
      .bind(reviewer,clean(body.reason,300)||"Bukti pembayaran belum dapat diverifikasi.",claim,body.id);
  const activation = env.DB.prepare(`UPDATE users SET plan=?,plan_expires_at=
      CASE WHEN plan=? AND julianday(plan_expires_at)>julianday('now') THEN datetime(plan_expires_at,'+30 days') ELSE datetime('now','+30 days') END
    WHERE id=(SELECT user_id FROM payment_orders WHERE id=? AND review_token=? AND status='confirmed')`)
    .bind(payment.plan,payment.plan,body.id,claim);
  const event = env.DB.prepare(`INSERT INTO plan_events(user_id,from_plan,to_plan,source,note)
    SELECT user_id,review_from_plan,plan,'manual_qris',id FROM payment_orders WHERE id=? AND review_token=? AND status='confirmed'`).bind(body.id,claim);
  const audit = env.DB.prepare(`INSERT INTO dev_audit(actor,action,target,detail,ok)
    SELECT ?,?,?,?,1 FROM payment_orders WHERE id=? AND review_token=?`)
    .bind(reviewer,`payment.${body.decision}`,body.id,JSON.stringify({plan:payment.plan,receipt_number:receipt}),body.id,claim);
  // All follow-on effects are predicate-gated by this review's unique claim,
  // not just preceded by an UPDATE whose changes are checked after commit.
  try {
    const result = await env.DB.batch(confirmed ? [review,activation,event,audit] : [review,audit]);
    if (!result[0]?.meta.changes) return json({ok:false,error:"payment_review_conflict_or_plan_protected"},409);
  } catch {
    if (confirmed && await env.DB.prepare("SELECT 1 AS used FROM payment_orders WHERE transfer_reference=?").bind(reference).first())
      return json({ok:false,error:"transfer_reference_already_used"},409);
    return json({ok:false,error:"payment_review_failed"},502);
  }
  return json({ok:true,status:body.decision,receipt_number:receipt,activated:confirmed});
}

export async function receipt(idValue: string, env: PaymentEnv, user: PaymentUser): Promise<Response> {
  const p = await env.DB.prepare("SELECT id, email, customer_name, plan, amount, status, submitted_at, reviewed_at, receipt_number FROM payment_orders WHERE id = ? AND user_id = ? AND email = ?")
    .bind(idValue, user.id, user.email).first<{ id: string; email: string; customer_name: string; plan: string; amount: number; status: string; submitted_at: string; reviewed_at: string | null; receipt_number: string | null }>();
  if (!p) return new Response("Transaksi tidak ditemukan", { status: 404 });
  if (p.status !== "confirmed") return new Response("Struk tersedia setelah pembayaran dikonfirmasi.", { status: 409 });
  const esc = (s: string) => s.replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;" }[c] || c));
  return new Response(`<!doctype html><meta charset="utf-8"><title>Struk ${esc(p.receipt_number || p.id)}</title><style>body{font:16px system-ui;max-width:520px;margin:40px auto;padding:20px;border:1px solid #ddd}h1{font-size:22px}dt{color:#666;margin-top:12px}dd{margin:2px 0}</style><h1>Struk Transaksi Swink</h1><dl><dt>Nomor struk</dt><dd>${esc(p.receipt_number || "-")}</dd><dt>Pelanggan</dt><dd>${esc(p.customer_name)}</dd><dt>Email</dt><dd>${esc(p.email)}</dd><dt>Paket</dt><dd>${esc(p.plan)}</dd><dt>Total</dt><dd>Rp${p.amount.toLocaleString("id-ID")}</dd><dt>Status</dt><dd>Dikonfirmasi</dd><dt>Waktu konfirmasi</dt><dd>${esc(p.reviewed_at || "-")}</dd></dl><p>Pembayaran QRIS statis diverifikasi manual.</p>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "referrer-policy": "no-referrer" } });
}
