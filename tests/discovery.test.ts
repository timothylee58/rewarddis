import assert from "node:assert/strict";
import test from "node:test";
import {
  createSessionSchema,
  marketCurrency,
  preferencesSchema,
  updateSessionSchema,
  type Preferences,
  type Product,
} from "../src/domain/contracts";
import {
  eligible,
  formatMoney,
  parseMoney,
  parseSgd,
  recommend,
} from "../src/domain/discovery";
import { demoCatalog } from "../src/server/catalog";
import type { MarketplaceOffer } from "../src/domain/marketplace";

const preferences: Preferences = {
  occasion: "A milestone",
  market: "SG",
  maxMinor: 15000,
  rewardStyle: "everyday_upgrade",
  direction: "commute",
  routine: "compact",
  exclusions: ["audio"],
};

test("money parsing preserves cents and rejects ambiguous or invalid budgets", () => {
  assert.equal(parseSgd("150"), 15000);
  assert.equal(parseSgd("19.99"), 1999);
  assert.equal(parseSgd("1.1"), 110);
  for (const value of [
    "0",
    "-1",
    "1e2",
    "12.999",
    "NaN",
    "150 SGD",
    "10000.01",
    "",
  ])
    assert.equal(parseSgd(value), null);
});

test("recommendations enforce every hard constraint across budgets and exclusions", () => {
  for (const maxMinor of [100, 1800, 2200, 3500, 15000]) {
    for (const exclusions of [
      [],
      ["audio"] as const,
      ["bags", "drinkware", "stationery", "audio"] as const,
    ]) {
      const state: Preferences = {
        ...preferences,
        maxMinor,
        exclusions: [...exclusions],
      };
      const results = recommend(demoCatalog, state, new Date("2026-01-01"));
      assert.ok(results.length <= 3);
      for (const item of results) {
        assert.ok(item.priceMinor <= maxMinor);
        assert.ok(!state.exclusions.includes(item.category));
        assert.equal(item.availability, "in_stock");
        assert.equal(item.market, "SG");
        assert.ok(item.directions.includes("commute"));
        assert.equal(
          item.title,
          demoCatalog.find((product) => product.id === item.id)?.title,
        );
      }
    }
  }
});

test("scarce catalog results are not padded and category diversity is preferred", () => {
  assert.equal(
    recommend(demoCatalog, { ...preferences, maxMinor: 100 }, new Date())
      .length,
    0,
  );
  assert.equal(
    recommend(demoCatalog, { ...preferences, maxMinor: 1800 }, new Date())
      .length,
    1,
  );
  const results = recommend(demoCatalog, preferences, new Date());
  assert.equal(results.length, 3);
  assert.equal(new Set(results.map((product) => product.category)).size, 3);
});

test("inactive, out of stock, and invalid-price products cannot become recommendations", () => {
  const product = demoCatalog[0];
  for (const patch of [
    { active: false },
    { availability: "out_of_stock" as const },
    { priceMinor: -1 },
    { priceMinor: 1.5 },
    { priceMinor: NaN },
  ]) {
    assert.equal(eligible({ ...product, ...patch }, preferences), false);
  }
});

test("API schemas reject unknown fields and invalid money", () => {
  assert.equal(
    preferencesSchema.safeParse({ ...preferences, maxMinor: 1.2 }).success,
    false,
  );
  assert.equal(
    updateSessionSchema.safeParse({
      version: 1,
      preferences: { currency: "USD" },
    }).success,
    false,
  );
  assert.equal(
    updateSessionSchema.safeParse({ version: 0, preferences: {} }).success,
    false,
  );
});

test("each market uses its native currency and never borrows another market's listings", () => {
  const now = new Date("2026-01-01");
  for (const market of ["SG", "MY"] as const) {
    const state = { ...preferences, market, maxMinor: 10000 };
    const results = recommend(demoCatalog, state, now);
    assert.equal(results.length, 3);
    assert.ok(
      results.every(
        (product) =>
          product.market === market &&
          product.currency === marketCurrency[market],
      ),
    );
    assert.ok(results.every((product) => product.priceMinor <= state.maxMinor));
  }
  const myOnly = demoCatalog.filter((product) => product.market === "MY");
  assert.deepEqual(recommend(myOnly, preferences, now), []);
  assert.equal(
    recommend(myOnly, { ...preferences, market: "MY", maxMinor: 1800 }, now)
      .length,
    1,
  );
  const sgBottle = demoCatalog.find((product) => product.id === "demo-bottle")!;
  const myBottle = demoCatalog.find(
    (product) => product.id === "demo-my-bottle",
  )!;
  assert.equal(sgBottle.priceMinor, 2800);
  assert.equal(myBottle.priceMinor, 4900);
  assert.equal(myBottle.imageKey, sgBottle.imageKey);
});

test("mismatched market currencies and duplicate products cannot fill the three choices", () => {
  const product = demoCatalog[0];
  assert.equal(eligible({ ...product, currency: "MYR" }, preferences), false);
  assert.equal(
    eligible(
      { ...product, currency: "USD" as Product["currency"] },
      preferences,
    ),
    false,
  );
  const duplicates = [product, { ...product }, { ...product }];
  assert.equal(recommend(duplicates, preferences, new Date()).length, 1);
});

test("SGD cents and MYR sen use exact parsing and explicit native display", () => {
  assert.equal(parseMoney("49.95"), 4995);
  assert.equal(parseMoney("10000.00"), 1_000_000);
  assert.equal(parseMoney("0.99"), null);
  assert.equal(parseMoney("RM49.95"), null);
  assert.equal(parseMoney("49,95"), null);
  assert.equal(formatMoney(4995, "SGD"), "S$49.95");
  assert.match(formatMoney(4995, "MYR"), /^RM\s?49\.95$/u);
  assert.equal(parseSgd("49.95"), parseMoney("49.95"));
});

test("market input is restricted and switching market requires an explicit new budget", () => {
  assert.equal(
    createSessionSchema.parse({ occasion: "A milestone", maxMinor: 5000 })
      .market,
    "SG",
  );
  assert.equal(
    createSessionSchema.parse({
      occasion: "A milestone",
      maxMinor: 5000,
      market: "MY",
    }).market,
    "MY",
  );
  assert.equal(
    createSessionSchema.safeParse({
      occasion: "A milestone",
      maxMinor: 5000,
      market: "US",
    }).success,
    false,
  );
  assert.equal(
    createSessionSchema.safeParse({
      occasion: "A milestone",
      maxMinor: 5000,
      market: "MY",
      currency: "SGD",
    }).success,
    false,
  );
  assert.equal(
    updateSessionSchema.safeParse({ version: 1, preferences: { market: "MY" } })
      .success,
    false,
  );
  assert.equal(
    updateSessionSchema.safeParse({
      version: 1,
      preferences: { market: "MY", maxMinor: 6000 },
    }).success,
    true,
  );
  assert.equal(
    updateSessionSchema.safeParse({
      version: 1,
      preferences: { maxMinor: 6000 },
    }).success,
    true,
  );
});

test("curated recommendations use eligible native offer prices and preserve observed timestamps", () => {
  const now = new Date("2026-11-30T00:00:00Z");
  const baseOffer: MarketplaceOffer = {
    id: "test-shopee",
    merchant: "Cheapest test merchant",
    provider: "shopee",
    market: "MY",
    currency: "MYR",
    priceMinor: 3500,
    url: "https://shopee.com.my/product/1/2",
    affiliate: false,
    verifiedAt: "2026-11-29T20:00:00Z",
    expiresAt: "2026-11-30T04:00:00Z",
  };
  const product: Product = {
    ...demoCatalog.find((item) => item.id === "demo-my-pouch")!,
    id: "test-curated-pouch",
    source: "curated",
    priceMinor: 9000,
    offers: [
      baseOffer,
      {
        ...baseOffer,
        id: "test-lazada",
        provider: "lazada",
        url: "https://www.lazada.com.my/products/test-i3.html",
        priceMinor: 3900,
        verifiedAt: "2026-11-29T21:00:00Z",
      },
      { ...baseOffer, id: "over-budget", priceMinor: 4100 },
    ],
  };
  const state: Preferences = { ...preferences, market: "MY", maxMinor: 4000 };
  const result = recommend([product], state, now)[0];
  assert.equal(result.priceMinor, 3500);
  assert.equal(result.offers?.length, 2);
  assert.equal(result.checkedAt, "2026-11-29T20:00:00Z");
  assert.equal(result.merchant, "Cheapest test merchant");
  assert.doesNotMatch(result.rationale, /demo/);
  assert.equal(product.priceMinor, 9000);
  assert.equal(product.offers?.length, 3);

  const cheaper = {
    ...product,
    id: "test-cheaper",
    offers: [{ ...baseOffer, id: "cheap", priceMinor: 2900 }],
  };
  assert.equal(recommend([product, cheaper], state, now)[0].id, "test-cheaper");
});

test("expired, future-dated and invalid curated offers cannot be recommended", () => {
  const now = new Date("2026-11-30T00:00:00Z");
  const offer: MarketplaceOffer = {
    id: "test-offer",
    merchant: "Test merchant",
    provider: "shopee",
    market: "MY",
    currency: "MYR",
    priceMinor: 3500,
    url: "https://shopee.com.my/product/1/2",
    affiliate: false,
    verifiedAt: "2026-11-29T20:00:00Z",
    expiresAt: "2026-11-30T04:00:00Z",
  };
  const product: Product = {
    ...demoCatalog.find((item) => item.id === "demo-my-pouch")!,
    source: "curated",
    offers: [offer],
  };
  const state: Preferences = { ...preferences, market: "MY", maxMinor: 4000 };
  for (const patch of [
    { expiresAt: now.toISOString() },
    { verifiedAt: "2026-11-30T01:00:00Z" },
    { expiresAt: "invalid" },
    { currency: "SGD" as const },
    { market: "SG" as const },
    { priceMinor: 4001 },
    { priceMinor: 3500.5 },
    { priceMinor: 0 },
  ]) {
    assert.deepEqual(
      recommend([{ ...product, offers: [{ ...offer, ...patch }] }], state, now),
      [],
    );
  }
  assert.deepEqual(recommend([{ ...product, offers: [] }], state, now), []);
});
