import type {
  Preferences,
  Product,
  Recommendation,
  RewardSession,
  Currency,
} from "./contracts";
import { marketCurrency } from "./contracts";
import type { MarketplaceOffer } from "./marketplace";

export function eligibleOffers(
  product: Product,
  preferences: Preferences,
  now: Date,
): MarketplaceOffer[] {
  const time = now.getTime();
  return (product.offers ?? []).filter(
    (offer) =>
      offer.market === preferences.market &&
      offer.market === product.market &&
      offer.currency === marketCurrency[preferences.market] &&
      offer.currency === product.currency &&
      Date.parse(offer.expiresAt) > time &&
      Date.parse(offer.verifiedAt) <= time &&
      Number.isSafeInteger(offer.priceMinor) &&
      offer.priceMinor > 0 &&
      offer.priceMinor <= preferences.maxMinor,
  );
}

export function eligible(
  product: Product,
  preferences: Preferences,
  now = new Date(),
): boolean {
  return (
    product.active &&
    product.market === preferences.market &&
    product.currency === marketCurrency[preferences.market] &&
    product.availability === "in_stock" &&
    (product.source === "curated"
      ? eligibleOffers(product, preferences, now).length > 0
      : Number.isSafeInteger(product.priceMinor) &&
        product.priceMinor >= 0 &&
        product.priceMinor <= preferences.maxMinor) &&
    !preferences.exclusions.includes(product.category) &&
    (!preferences.direction ||
      product.directions.includes(preferences.direction))
  );
}

export function recommend(
  catalog: readonly Product[],
  preferences: Preferences,
  now: Date,
): Recommendation[] {
  const ranked = catalog
    .filter((product) => eligible(product, preferences, now))
    .map((product) => {
      if (product.source !== "curated") return product;
      const offers = eligibleOffers(product, preferences, now).sort(
        (a, b) => a.priceMinor - b.priceMinor || a.id.localeCompare(b.id),
      );
      return {
        ...product,
        offers,
        priceMinor: offers[0].priceMinor,
        merchant: offers[0].merchant,
      };
    })
    .filter(
      (product, index, products) =>
        products.findIndex((other) => other.id === product.id) === index,
    )
    .sort((a, b) => {
      const score = (product: Product) =>
        preferences.routine && product.attributes.includes(preferences.routine)
          ? 1
          : 0;
      return (
        score(b) - score(a) ||
        a.priceMinor - b.priceMinor ||
        a.id.localeCompare(b.id)
      );
    });
  // Prefer different categories, then fill remaining slots with eligible items.
  const distinct = ranked.filter(
    (product, index) =>
      ranked.findIndex((other) => other.category === product.category) ===
      index,
  );
  return [
    ...distinct,
    ...ranked.filter((product) => !distinct.includes(product)),
  ]
    .slice(0, 3)
    .map((product) => ({
      ...product,
      checkedAt:
        product.source === "curated"
          ? product.offers![0].verifiedAt
          : now.toISOString(),
      rationale:
        preferences.routine && product.attributes.includes(preferences.routine)
          ? `Tagged ${preferences.routine} in the ${product.source === "curated" ? "catalog" : "demo catalog"}, matching your preference.`
          : `Matches your selected direction and fits your item budget.`,
      evidenceTags: product.attributes,
    }));
}

export function stageFor(preferences: Preferences): RewardSession["stage"] {
  if (!preferences.rewardStyle) return "reward_style";
  if (!preferences.direction) return "direction";
  if (!preferences.routine) return "routine";
  return "recommendations";
}

/** Currency input is parsed as digits, never floating point multiplied by 100. */
export function parseMoney(value: string): number | null {
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return amount >= 100 && amount <= 1_000_000 ? amount : null;
}

export function formatMoney(minor: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === "SGD" ? "en-SG" : "en-MY", {
    style: "currency",
    currency,
  })
    .formatToParts(minor / 100)
    .map((part) =>
      part.type === "currency"
        ? currency === "SGD"
          ? "S$"
          : "RM"
        : part.value,
    )
    .join("");
}

// Backwards-compatible names for the original Singapore-only API.
export const parseSgd = parseMoney;
export function formatSgd(minor: number): string {
  return formatMoney(minor, "SGD");
}
