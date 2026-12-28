import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { reapExpiredPlans } from "../../../apps/edge/src/plan-sweep.ts";

/**
 * These tests run the real sweep implementation from apps/edge/src/plan-sweep.ts
 * against an in-memory SQLite database exposed through the same
 * prepare/bind/all/run surface Cloudflare D1 provides. No Worker runtime is
 * needed, so the suite stays fast enough to live in `npm test`.
 */

const SCHEMA = `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    plan TEXT NOT NULL DEFAULT 'free',
    plan_expires_at TEXT,
    role TEXT NOT NULL DEFAULT 'creator'
  );
  CREATE TABLE plan_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    from_plan TEXT NOT NULL,
    to_plan TEXT NOT NULL,
    source TEXT NOT NULL,
    note TEXT
  );
`;

/** Wraps node:sqlite in the tiny subset of the D1 API the sweep consumes. */
function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);

  const makeStatement = (query, bound = []) => ({
    bind: (...values) => makeStatement(query, values),
    all: async () => ({ results: db.prepare(query).all(...bound) }),
    run: async () => {
      const info = db.prepare(query).run(...bound);
      return { meta: { changes: Number(info.changes ?? 0) } };
    }
  });

  return { db, env: { DB: { prepare: (q) => makeStatement(q) } } };
}

const iso = (msFromNow) => new Date(Date.now() + msFromNow).toISOString();
const HOUR = 3600_000;
const DAY = 24 * HOUR;

function seedUsers(db, rows) {
  const stmt = db.prepare("INSERT INTO users (id, plan, plan_expires_at) VALUES (?, ?, ?)");
  for (const r of rows) stmt.run(r.id, r.plan, r.plan_expires_at ?? null);
}

function userRow(db, id) {
  return db.prepare("SELECT plan, plan_expires_at FROM users WHERE id = ?").get(id);
}

function events(db, userId) {
  return db.prepare("SELECT * FROM plan_events WHERE user_id = ? ORDER BY id").all(userId);
}

test("downgrades a paid plan whose expiry has passed", async () => {
  const { db, env } = makeDb();
  seedUsers(db, [{ id: 1, plan: "xrv", plan_expires_at: iso(-HOUR) }]);

  assert.equal(await reapExpiredPlans(env), 1);

  const row = userRow(db, 1);
  assert.equal(row.plan, "free");
  assert.equal(row.plan_expires_at, null);

  const log = events(db, 1);
  assert.equal(log.length, 1);
  assert.equal(log[0].from_plan, "xrv");
  assert.equal(log[0].to_plan, "free");
  assert.equal(log[0].source, "expiry");
  assert.ok(log[0].note, "audit row must explain why the plan changed");
});

test("leaves live plans untouched", async () => {
  const { db, env } = makeDb();
  seedUsers(db, [{ id: 2, plan: "xlv", plan_expires_at: iso(DAY) }]);

  assert.equal(await reapExpiredPlans(env), 0);

  const row = userRow(db, 2);
  assert.equal(row.plan, "xlv");
  assert.ok(row.plan_expires_at);
  assert.equal(events(db, 2).length, 0);
});

test("never touches free accounts or rows without an expiry", async () => {
  const { db, env } = makeDb();
  seedUsers(db, [
    { id: 3, plan: "free", plan_expires_at: null },
    { id: 4, plan: "xrv", plan_expires_at: null },
    { id: 5, plan: "xlv", plan_expires_at: "" }
  ]);

  assert.equal(await reapExpiredPlans(env), 0);
  for (const id of [3, 4, 5]) assert.equal(events(db, id).length, 0);
  assert.equal(userRow(db, 4).plan, "xrv");
});

test("an unparseable expiry is ignored rather than silently downgrading", async () => {
  const { db, env } = makeDb();
  seedUsers(db, [{ id: 6, plan: "xrv", plan_expires_at: "bukan-tanggal" }]);

  assert.equal(await reapExpiredPlans(env), 0);
  assert.equal(userRow(db, 6).plan, "xrv");
});

test("a second concurrent sweep cannot double-log the same user", async () => {
  const { db, env } = makeDb();
  seedUsers(db, [{ id: 7, plan: "xrv", plan_expires_at: iso(-HOUR) }]);

  // Both sweeps read the same expiring snapshot before either writes...
  const [a, b] = await Promise.all([reapExpiredPlans(env), reapExpiredPlans(env)]);

  assert.equal(a + b, 1, "exactly one sweep wins the conditional UPDATE");
  assert.equal(events(db, 7).length, 1, "no duplicate expiry audit rows");
});

test("is idempotent across repeated runs", async () => {
  const { db, env } = makeDb();
  seedUsers(db, [
    { id: 8, plan: "xrv", plan_expires_at: iso(-2 * DAY) },
    { id: 9, plan: "xlv", plan_expires_at: iso(-HOUR) }
  ]);

  assert.equal(await reapExpiredPlans(env), 2);
  assert.equal(await reapExpiredPlans(env), 0);
  assert.equal(events(db, 8).length, 1);
  assert.equal(events(db, 9).length, 1);
});

test("expiry sweep does not downgrade an explicit developer", async()=>{
  const {db,env}=makeDb();seedUsers(db,[{id:501,plan:"xlv",plan_expires_at:iso(-HOUR)}]);
  db.prepare("UPDATE users SET role='developer' WHERE id=501").run();
  assert.equal(await reapExpiredPlans(env),0);assert.equal(userRow(db,501).plan,"xlv");
});
