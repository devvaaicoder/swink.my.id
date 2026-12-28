/**
 * Plan expiry sweep.
 *
 * D1 is the single source of truth for plan state, but `users.plan` alone is
 * not enough: a paid plan is only valid while `plan_expires_at` is in the
 * future. Rendering and publishing already resolve the *effective* plan, but
 * the stored row still needs to be brought back in line eventually so that
 * dashboards, billing and admin views agree with what the site actually does.
 *
 * This module is deliberately free of Worker globals so it can run under
 * `node --test` against an in-memory SQLite database. `env.DB` is typed by the
 * narrow `PlanSweepDb` interface rather than `D1Database` for the same reason.
 */

/** Minimal D1 surface this module needs (satisfied by `D1Database`). */
export interface PlanSweepStatement {
  bind(...values: unknown[]): PlanSweepStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}

export interface PlanSweepDb {
  prepare(query: string): PlanSweepStatement;
}

export interface PlanSweepEnv {
  DB: PlanSweepDb;
}

/** Hard cap per run so a single sweep can never hold a Worker for too long. */
const SWEEP_BATCH = 500;

/**
 * Downgrades every paid plan whose `plan_expires_at` has passed.
 *
 * Each downgrade is a conditional UPDATE guarded by the expiry predicate, so
 * two concurrent sweeps cannot both claim the same user: the loser sees
 * `changes === 0` and skips the audit row. That keeps `plan_events` free of
 * duplicate `expiry` entries without needing a transaction.
 *
 * Returns the number of accounts actually downgraded.
 */
export async function reapExpiredPlans(env: PlanSweepEnv): Promise<number> {
  const { results } = await env.DB.prepare(
    `SELECT id, plan FROM users
     WHERE role != 'developer' AND plan != 'free'
       AND plan_expires_at IS NOT NULL
       AND plan_expires_at != ''
       AND julianday(plan_expires_at) IS NOT NULL
       AND julianday(plan_expires_at) <= julianday('now')
     ORDER BY id
     LIMIT ${SWEEP_BATCH}`
  ).all<{ id: number; plan: string }>();

  if (!results.length) return 0;

  let reaped = 0;
  for (const row of results) {
    const res = await env.DB.prepare(
      `UPDATE users SET plan = 'free', plan_expires_at = NULL
       WHERE id = ? AND role != 'developer' AND plan = ? AND plan_expires_at IS NOT NULL
         AND julianday(plan_expires_at) <= julianday('now')`
    )
      .bind(row.id, row.plan)
      .run();

    if (!res.meta.changes) continue; // another worker won the race
    reaped++;

    await env.DB.prepare(
      `INSERT INTO plan_events (user_id, from_plan, to_plan, source, note)
       VALUES (?, ?, 'free', 'expiry', ?)`
    )
      .bind(row.id, row.plan, "plan_expires_at lewat")
      .run();
  }

  return reaped;
}
