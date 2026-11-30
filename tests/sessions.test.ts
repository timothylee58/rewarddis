import assert from "node:assert/strict";
import test from "node:test";
import { demoCatalog } from "../src/server/catalog";
import { ServiceError, SessionService } from "../src/server/sessions";
import { MemorySessionRepository } from "../src/server/session-repository";

async function ready(service: SessionService) {
  const { session: initial, token } = await service.create({
    occasion: "First paycheck",
    maxMinor: 15000,
  });
  let session = await service.update(initial.id, token, initial.version, {
    rewardStyle: "everyday_upgrade",
  });
  session = await service.update(session.id, token, session.version, {
    direction: "commute",
    exclusions: ["audio"],
  });
  session = await service.update(session.id, token, session.version, {
    routine: "compact",
  });
  return { session, token };
}
const code = (expected: string) => (error: unknown) =>
  error instanceof ServiceError && error.code === expected;

test("separate service instances share state and only one concurrent version wins", async () => {
  const repository = new MemorySessionRepository();
  const first = new SessionService(undefined, undefined, repository);
  const second = new SessionService(undefined, undefined, repository);
  const { session, token } = await first.create({
    occasion: "A milestone",
    maxMinor: 4000,
  });
  assert.equal((await second.read(session.id, token)).id, session.id);
  const attempts = await Promise.allSettled([
    first.update(session.id, token, 1, { maxMinor: 2000 }),
    second.update(session.id, token, 1, { maxMinor: 6000 }),
  ]);
  assert.equal(
    attempts.filter((result) => result.status === "fulfilled").length,
    1,
  );
  const rejected = attempts.find((result) => result.status === "rejected");
  assert.ok(
    rejected?.status === "rejected" && code("stale_version")(rejected.reason),
  );
  assert.equal((await second.read(session.id, token)).version, 2);
  await second.delete(session.id, token);
  await assert.rejects(
    () => first.read(session.id, token),
    code("session_not_found"),
  );
});

test("repository writes cannot revive a deleted or expired session", async () => {
  const repository = new MemorySessionRepository();
  const service = new SessionService(undefined, undefined, repository);
  const { session, token } = await service.create({
    occasion: "A milestone",
    maxMinor: 4000,
  });
  const entry = (await repository.read(session.id))!;
  assert.equal(
    await repository.update(entry, 1, Date.parse(session.expiresAt)),
    false,
  );
  await service.delete(session.id, token);
  assert.equal(await repository.update(entry, 1, Date.now()), false);
});

test("another session token cannot read, mutate, or delete a discovery", async () => {
  const service = new SessionService();
  const { session, token } = await ready(service);
  const other = await service.create({
    occasion: "Just because",
    maxMinor: 2000,
  });
  await assert.rejects(
    () => service.read(session.id, other.token),
    code("session_not_found"),
  );
  await assert.rejects(
    () => service.update(session.id, undefined, session.version, {}),
    code("session_not_found"),
  );
  await assert.rejects(
    () => service.delete(session.id, other.token),
    code("session_not_found"),
  );
  assert.equal(
    (await service.read(session.id, token)).version,
    session.version,
  );
});

test("stale concurrent updates are rejected and returned state is isolated", async () => {
  const service = new SessionService();
  const { session, token } = await ready(service);
  const updated = await service.update(session.id, token, session.version, {
    maxMinor: 2000,
  });
  await assert.rejects(
    () =>
      service.update(session.id, token, session.version, { maxMinor: 99000 }),
    code("stale_version"),
  );
  updated.preferences.maxMinor = 1;
  assert.equal(
    (await service.read(session.id, token)).preferences.maxMinor,
    2000,
  );
});

test("refining a selected item invalidates selection and preserves exclusions", async () => {
  const service = new SessionService();
  const { session, token } = await ready(service);
  const selected = await service.select(
    session.id,
    token,
    session.version,
    session.recommendations[0].id,
  );
  assert.equal(selected.stage, "selected");
  const updated = await service.update(session.id, token, selected.version, {
    maxMinor: 1800,
  });
  assert.equal(updated.selectedProductId, null);
  assert.deepEqual(updated.preferences.exclusions, ["audio"]);
  assert.equal(updated.recommendations.length, 1);
  const changed = await service.update(session.id, token, updated.version, {
    direction: "keepsake",
  });
  assert.equal(changed.stage, "routine");
  assert.equal(changed.recommendations.length, 0);
  assert.deepEqual(changed.preferences.exclusions, ["audio"]);
});

test("selection rejects IDs not shown, changed prices, and newly unavailable stock", async () => {
  const catalog = structuredClone(demoCatalog);
  const service = new SessionService({ list: () => catalog });
  const { session, token } = await ready(service);
  await assert.rejects(
    () => service.select(session.id, token, session.version, "demo-headphones"),
    code("product_unavailable"),
  );
  const item = catalog.find(
    (product) => product.id === session.recommendations[0].id,
  )!;
  const price = item.priceMinor;
  item.priceMinor += 1;
  await assert.rejects(
    () => service.select(session.id, token, session.version, item.id),
    code("price_changed"),
  );
  item.priceMinor = price;
  item.availability = "out_of_stock";
  await assert.rejects(
    () => service.select(session.id, token, session.version, item.id),
    code("product_unavailable"),
  );
});

test("sessions expire after 30 minutes and deletion removes access", async () => {
  let now = new Date("2026-01-01T00:00:00Z");
  const service = new SessionService(undefined, () => now);
  const first = await ready(service);
  now = new Date("2026-01-01T00:30:00Z");
  await assert.rejects(
    () => service.read(first.session.id, first.token),
    code("session_not_found"),
  );
  const second = await ready(service);
  await service.delete(second.session.id, second.token);
  await assert.rejects(
    () => service.read(second.session.id, second.token),
    code("session_not_found"),
  );
});
