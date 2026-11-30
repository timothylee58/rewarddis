import { getCloudflareContext } from "@opennextjs/cloudflare";
import { D1SessionRepository } from "./d1-session-repository";
import { SessionService } from "./sessions";

const local = globalThis as typeof globalThis & {
  rewardSessions?: SessionService;
};

export function getSessionService() {
  if (process.env.SESSION_STORE === "d1") {
    const { env } = getCloudflareContext();
    if (!env.SESSIONS_DB)
      throw new Error("Cloudflare session database is not bound");
    return new SessionService(
      undefined,
      undefined,
      new D1SessionRepository(env.SESSIONS_DB),
    );
  }
  return (local.rewardSessions ??= new SessionService());
}
