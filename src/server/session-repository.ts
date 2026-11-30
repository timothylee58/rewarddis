import type { RewardSession } from "../domain/contracts";

export interface SessionEntry {
  session: RewardSession;
  tokenHash: string;
}

/** Writes must atomically enforce capacity, ownership, expiry and version. */
export interface SessionRepository {
  create(entry: SessionEntry, now: number): Promise<boolean>;
  read(id: string): Promise<SessionEntry | undefined>;
  update(entry: SessionEntry, expected: number, now: number): Promise<boolean>;
  delete(id: string, tokenHash: string, now: number): Promise<boolean>;
}

export class MemorySessionRepository implements SessionRepository {
  private entries = new Map<string, SessionEntry>();

  async create(entry: SessionEntry, now: number) {
    for (const [id, stored] of this.entries) {
      if (Date.parse(stored.session.expiresAt) <= now) this.entries.delete(id);
    }
    if (this.entries.size >= 1000) return false;
    this.entries.set(entry.session.id, structuredClone(entry));
    return true;
  }

  async read(id: string) {
    const entry = this.entries.get(id);
    return entry ? structuredClone(entry) : undefined;
  }

  async update(entry: SessionEntry, expected: number, now: number) {
    const current = this.entries.get(entry.session.id);
    if (
      !current ||
      current.tokenHash !== entry.tokenHash ||
      current.session.version !== expected ||
      Date.parse(current.session.expiresAt) <= now
    )
      return false;
    this.entries.set(entry.session.id, structuredClone(entry));
    return true;
  }

  async delete(id: string, tokenHash: string, now: number) {
    const entry = this.entries.get(id);
    if (
      !entry ||
      entry.tokenHash !== tokenHash ||
      Date.parse(entry.session.expiresAt) <= now
    )
      return false;
    return this.entries.delete(id);
  }
}
