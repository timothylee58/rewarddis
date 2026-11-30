import { z } from "zod";
import {
  currencySchema,
  marketSchema,
  marketCurrency,
  type Currency,
  type Market,
} from "./contracts";

export const marketplaceSchema = z.enum(["shopee", "lazada"]);
export type Marketplace = z.infer<typeof marketplaceSchema>;
export function marketplaceListingKey(
  value: string,
  provider: Marketplace,
  market: Market,
) {
  const path = new URL(value).pathname;
  const id =
    provider === "shopee"
      ? (
          path.match(/\/product\/(\d+)\/(\d+)/) ??
          path.match(/-?i\.(\d+)\.(\d+)/)
        )
          ?.slice(1)
          .join(":")
      : path.match(/-i(\d+)(?:-s\d+)?\.html$/)?.[1];
  return `${provider}:${market}:${id}`;
}
const hosts: Record<Marketplace, Record<Market, string[]>> = {
  shopee: {
    SG: ["shopee.sg", "www.shopee.sg"],
    MY: ["shopee.com.my", "www.shopee.com.my"],
  },
  lazada: {
    SG: ["lazada.sg", "www.lazada.sg"],
    MY: ["lazada.com.my", "www.lazada.com.my"],
  },
};

/** Only canonical product pages; short links/search pages need separate verification. */
export function validMarketplaceUrl(
  value: string,
  provider: Marketplace,
  market: Market,
) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.hash ||
      !hosts[provider][market].includes(url.hostname)
    )
      return false;
    return provider === "shopee"
      ? /^(?:\/product\/\d+\/\d+\/?|\/[^/]+-i\.\d+\.\d+\/?|\/[^/]*i\.\d+\.\d+\/?)$/.test(
          url.pathname,
        )
      : /^\/products\/[^/]+-i\d+(?:-s\d+)?\.html$/.test(url.pathname);
  } catch {
    return false;
  }
}

export const marketplaceOfferSchema = z
  .object({
    id: z.string().min(1).max(80),
    merchant: z.string().min(1).max(160),
    provider: marketplaceSchema,
    market: marketSchema,
    currency: currencySchema,
    priceMinor: z.number().int().min(1).max(1_000_000),
    url: z.string().max(2048),
    affiliate: z.boolean(),
    verifiedAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
  })
  .strict()
  .superRefine((offer, ctx) => {
    if (
      offer.currency !== marketCurrency[offer.market] ||
      !validMarketplaceUrl(offer.url, offer.provider, offer.market)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Use a matching native currency and canonical marketplace product URL.",
      });
    }
    const span = Date.parse(offer.expiresAt) - Date.parse(offer.verifiedAt);
    if (span <= 0 || span > 86_400_000)
      ctx.addIssue({
        code: "custom",
        message:
          "An observed listing must expire within 24 hours of verification.",
      });
  });
export type MarketplaceOffer = z.infer<typeof marketplaceOfferSchema>;

export const marketplaceClickSchema = z
  .object({
    version: z.number().int().positive(),
    productId: z.string().min(1).max(80),
    offerId: z.string().min(1).max(80),
    eventId: z.uuid(),
  })
  .strict();
export type MarketplaceClickInput = z.infer<typeof marketplaceClickSchema>;
export interface MarketplaceClick {
  eventId: string;
  productId: string;
  offerId: string;
  provider: Marketplace;
  market: Market;
  currency: Currency;
  priceMinor: number;
  rank: number;
  recommendationVersion: number;
  createdAt: string;
  affiliate: boolean;
}
