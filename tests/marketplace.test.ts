import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { NextRequest } from "next/server";
import type { Product } from "../src/domain/contracts";
import {
  marketplaceOfferSchema,
  validMarketplaceUrl,
} from "../src/domain/marketplace";
import { validateCuratedCatalog } from "../src/server/curated-catalog";
import { MemorySessionRepository } from "../src/server/session-repository";
import { SessionService, ServiceError } from "../src/server/sessions";
import { POST, GET } from "../src/app/api/v1/reward-sessions/[id]/clicks/route";

const now = new Date("2026-11-30T00:00:00Z");
function product(): Product {
  return {
    id: "test-bag-my",
    title: "Test bag",
    description: "Integration test fixture, not a real listing",
    merchant: "Test source",
    source: "curated",
    category: "bags",
    directions: ["commute"],
    attributes: ["practical"],
    market: "MY",
    currency: "MYR",
    priceMinor: 5000,
    active: true,
    availability: "in_stock",
    offers: [
      {
        id: "test-shopee-my",
        merchant: "Test merchant",
        provider: "shopee",
        market: "MY",
        currency: "MYR",
        priceMinor: 5000,
        url: "https://shopee.com.my/product/123/456",
        affiliate: false,
        verifiedAt: "2026-11-29T23:30:00Z",
        expiresAt: "2026-11-30T01:00:00Z",
      },
    ],
  };
}
async function ready(
  catalog = [product()],
  repository = new MemorySessionRepository(),
) {
  const service = new SessionService(
    { list: () => catalog },
    () => now,
    repository,
  );
  const { session: initial, token } = await service.create({
    occasion: "Test",
    market: "MY",
    maxMinor: 10000,
  });
  let session = await service.update(initial.id, token, initial.version, {
    rewardStyle: "everyday_upgrade",
  });
  session = await service.update(session.id, token, session.version, {
    direction: "commute",
  });
  session = await service.update(session.id, token, session.version, {
    routine: "practical",
  });
  return { service, session, token, catalog, repository };
}
const code = (value: string) => (error: unknown) =>
  error instanceof ServiceError && error.code === value;
const input = (version: number) => ({
  version,
  productId: "test-bag-my",
  offerId: "test-shopee-my",
  eventId: randomUUID(),
});

test("marketplace destinations require canonical HTTPS product pages in the selected market", () => {
  assert.equal(
    validMarketplaceUrl(
      "https://shopee.com.my/product/123/456",
      "shopee",
      "MY",
    ),
    true,
  );
  assert.equal(
    validMarketplaceUrl(
      "https://www.lazada.sg/products/test-i123-s456.html",
      "lazada",
      "SG",
    ),
    true,
  );
  for (const url of [
    "http://shopee.com.my/product/123/456",
    "https://shopee.com.my.evil.test/product/123/456",
    "https://user@shopee.com.my/product/123/456",
    "https://shopee.sg/product/123/456",
    "https://shopee.com.my/search?keyword=bag",
    "https://shopee.com.my:444/product/123/456",
    "javascript:alert(1)",
    "https://shope.ee/unknown",
  ]) {
    assert.equal(validMarketplaceUrl(url, "shopee", "MY"), false, url);
  }
  const offer = product().offers![0];
  assert.equal(
    marketplaceOfferSchema.safeParse({ ...offer, currency: "SGD" }).success,
    false,
  );
  assert.equal(
    marketplaceOfferSchema.safeParse({
      ...offer,
      expiresAt: "2026-12-05T00:00:00Z",
    }).success,
    false,
  );
});

test("curated import rejects mismatched markets and duplicate choices", () => {
  assert.equal(validateCuratedCatalog([product()]).length, 1);
  assert.throws(() => validateCuratedCatalog([product(), product()]));
  const duplicate = product();
  duplicate.id = "another-product";
  duplicate.offers![0].id = "another-offer";
  duplicate.offers![0].url =
    "https://www.shopee.com.my/Different-Slug-i.123.456?utm_source=test";
  assert.throws(() => validateCuratedCatalog([product(), duplicate]));
  assert.throws(() => validateCuratedCatalog([{ ...product(), market: "SG" }]));
  assert.throws(() => validateCuratedCatalog([{ ...product(), offers: [] }]));
});

test("clicks persist native amount and server-derived rank, are idempotent, and delete with the session", async () => {
  const { service, session, token, repository, catalog } = await ready();
  const click = input(session.version);
  const result = await service.recordClick(session.id, token, click);
  assert.equal(result.destination, catalog[0].offers![0].url);
  assert.equal(result.event.rank, 1);
  assert.equal(result.event.currency, "MYR");
  assert.equal(result.event.priceMinor, 5000);
  assert.equal(result.session.version, session.version + 1);
  const retry = await service.recordClick(session.id, token, click);
  assert.equal(retry.session.outboundClicks?.length, 1);
  assert.equal(retry.session.version, result.session.version);
  await assert.rejects(
    () =>
      service.recordClick(session.id, token, {
        ...click,
        offerId: "different-offer",
      }),
    code("event_conflict"),
  );
  assert.equal("token" in retry.event, false);
  const otherInstance = new SessionService(
    { list: () => catalog },
    () => now,
    repository,
  );
  assert.equal(
    (await otherInstance.read(session.id, token)).outboundClicks?.length,
    1,
  );
  await otherInstance.delete(session.id, token);
  await assert.rejects(
    () => service.read(session.id, token),
    code("session_not_found"),
  );
});

test("tracking rejects wrong owner, hidden products, stale versions and changed offers", async () => {
  const { service, session, token, catalog } = await ready();
  await assert.rejects(
    () => service.recordClick(session.id, "wrong", input(session.version)),
    code("session_not_found"),
  );
  await assert.rejects(
    () =>
      service.recordClick(session.id, token, {
        ...input(session.version),
        productId: "not-shown",
      }),
    code("offer_unavailable"),
  );
  await assert.rejects(
    () => service.recordClick(session.id, token, input(1)),
    code("stale_version"),
  );
  catalog[0].offers![0].priceMinor = 5500;
  await assert.rejects(
    () => service.recordClick(session.id, token, input(session.version)),
    code("offer_changed"),
  );
  catalog[0].offers![0].expiresAt = now.toISOString();
  await assert.rejects(
    () => service.recordClick(session.id, token, input(session.version)),
    code("offer_unavailable"),
  );
  assert.equal(
    (await service.read(session.id, token)).outboundClicks?.length,
    0,
  );
});

test("concurrent clicks cannot overwrite each other's records", async () => {
  const { service, session, token } = await ready();
  const attempts = await Promise.allSettled([
    service.recordClick(session.id, token, input(session.version)),
    service.recordClick(session.id, token, input(session.version)),
  ]);
  assert.equal(
    attempts.filter((attempt) => attempt.status === "fulfilled").length,
    1,
  );
  assert.equal(
    (await service.read(session.id, token)).outboundClicks?.length,
    1,
  );
});

test("a session bounds outbound click history to fifty entries", async () => {
  const { service, session, token } = await ready();
  let current = session;
  for (let index = 0; index < 50; index++)
    current = (
      await service.recordClick(session.id, token, input(current.version))
    ).session;
  await assert.rejects(
    () => service.recordClick(session.id, token, input(current.version)),
    code("click_limit"),
  );
  assert.equal(
    (await service.read(session.id, token)).outboundClicks?.length,
    50,
  );
});

test("market change requires explicit new budget; old deployed sessions normalize to SG", async () => {
  const { service, session, token } = await ready();
  await assert.rejects(
    () => service.update(session.id, token, session.version, { market: "SG" }),
    code("invalid_request"),
  );
  const switched = await service.update(session.id, token, session.version, {
    market: "SG",
    maxMinor: 4000,
  });
  assert.equal(switched.preferences.market, "SG");
  assert.equal(switched.selectedProductId, null);
  assert.equal(switched.recommendations.length, 0);
  const repo = new MemorySessionRepository();
  const old = new SessionService(undefined, () => now, repo);
  const created = await old.create({
    occasion: "Legacy session",
    maxMinor: 2000,
  });
  const entry = (await repo.read(created.session.id))!;
  Reflect.deleteProperty(entry.session.preferences, "market");
  Reflect.deleteProperty(entry.session, "outboundClicks");
  await repo.update(entry, 1, now.getTime());
  assert.equal(
    (await old.read(created.session.id, created.token)).preferences.market,
    "SG",
  );
});

test("click HTTP routes enforce owner/origin/schema and expose no-store session counts", async () => {
  const { service, session, token } = await ready();
  const globals = globalThis as typeof globalThis & {
    rewardSessions?: SessionService;
  };
  const previous = globals.rewardSessions;
  globals.rewardSessions = service;
  const path = `http://localhost:3000/api/v1/reward-sessions/${session.id}/clicks`;
  const context = { params: Promise.resolve({ id: session.id }) };
  const request = (body: unknown, origin = "http://localhost:3000") =>
    new NextRequest(path, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        cookie: `rewarddis_session=${token}`,
      },
      body: JSON.stringify(body),
    });
  try {
    assert.equal(
      (
        await POST(
          request(input(session.version), "https://other.example"),
          context,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await POST(
          request({ ...input(session.version), url: "https://evil.test" }),
          context,
        )
      ).status,
      400,
    );
    assert.equal(
      (await POST(request(input(session.version)), context)).status,
      200,
    );
    assert.equal((await GET(new NextRequest(path), context)).status, 404);
    const report = await GET(
      new NextRequest(path, {
        headers: { cookie: `rewarddis_session=${token}` },
      }),
      context,
    );
    assert.equal(report.headers.get("cache-control"), "no-store");
    assert.deepEqual(((await report.json()) as { counts: unknown }).counts, {
      total: 1,
      shopee: 1,
      lazada: 0,
    });
  } finally {
    globals.rewardSessions = previous;
  }
});
