import type { SessionEntry, SessionRepository } from "./session-repository";

/** A shared store for Workers. No raw bearer tokens are persisted. */
export class D1SessionRepository implements SessionRepository {
  constructor(private db: D1Database) {}

  async create(entry: SessionEntry, now: number) {
    const { session, tokenHash } = entry;
    const results = await this.db.batch([
      this.db
        .prepare("DELETE FROM reward_sessions WHERE expires_at <= ?")
        .bind(now),
      this.db
        .prepare(
          `INSERT INTO reward_sessions (id, token_hash, version, expires_at, payload)
        SELECT ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM reward_sessions) < 1000`,
        )
        .bind(
          session.id,
          tokenHash,
          session.version,
          Date.parse(session.expiresAt),
          JSON.stringify(session),
        ),
    ]);
    return results[1].meta.changes === 1;
  }

  async read(id: string): Promise<SessionEntry | undefined> {
    const row = await this.db
      .prepare("SELECT payload, token_hash FROM reward_sessions WHERE id = ?")
      .bind(id)
      .first<{ payload: string; token_hash: string }>();
    return row
      ? { session: JSON.parse(row.payload), tokenHash: row.token_hash }
      : undefined;
  }

  async update(entry: SessionEntry, expected: number, now: number) {
    const { session, tokenHash } = entry;
    const result = await this.db
      .prepare(
        `UPDATE reward_sessions SET payload = ?, version = ?
      WHERE id = ? AND token_hash = ? AND version = ? AND expires_at > ?`,
      )
      .bind(
        JSON.stringify(session),
        session.version,
        session.id,
        tokenHash,
        expected,
        now,
      )
      .run();
    return result.meta.changes === 1;
  }

  async delete(id: string, tokenHash: string, now: number) {
    const result = await this.db
      .prepare(
        "DELETE FROM reward_sessions WHERE id = ? AND token_hash = ? AND expires_at > ?",
      )
      .bind(id, tokenHash, now)
      .run();
    return result.meta.changes === 1;
  }
}
