import { z } from "zod";
import listings from "./marketplace-listings.json";
import {
  currencySchema,
  directionSchema,
  exclusionSchema,
  marketSchema,
  marketCurrency,
  type Product,
} from "../domain/contracts";
import {
  marketplaceOfferSchema,
  marketplaceListingKey,
} from "../domain/marketplace";

export const curatedProductSchema = z
  .object({
    id: z.string().min(1).max(80),
    title: z.string().min(1).max(160),
    description: z.string().min(1).max(500),
    merchant: z.string().min(1).max(160),
    category: exclusionSchema,
    directions: z.array(directionSchema).min(1).max(3),
    attributes: z.array(z.string().min(1).max(50)).max(12),
    priceMinor: z.number().int().positive().max(1_000_000),
    currency: currencySchema,
    market: marketSchema,
    source: z.literal("curated"),
    active: z.boolean(),
    availability: z.enum(["in_stock", "out_of_stock"]),
    offers: z.array(marketplaceOfferSchema).min(1).max(6),
  })
  .strict()
  .superRefine((product, ctx) => {
    if (
      product.currency !== marketCurrency[product.market] ||
      product.offers.some(
        (offer) =>
          offer.market !== product.market ||
          offer.currency !== product.currency,
      )
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "All product offers must belong to the same native market and currency.",
      });
    }
  });

export function validateCuratedCatalog(input: unknown): Product[] {
  const products = z.array(curatedProductSchema).max(1000).parse(input);
  const productIds = new Set<string>();
  const offerIds = new Set<string>();
  const destinations = new Set<string>();
  for (const product of products) {
    if (productIds.has(product.id)) throw new Error("Duplicate product ID");
    productIds.add(product.id);
    for (const offer of product.offers) {
      const destination = marketplaceListingKey(
        offer.url,
        offer.provider,
        offer.market,
      );
      if (offerIds.has(offer.id) || destinations.has(destination))
        throw new Error(
          "Duplicate marketplace offer; group offers under one product choice",
        );
      offerIds.add(offer.id);
      destinations.add(destination);
    }
  }
  return products;
}

// Operator-maintained catalog. No provider access or live inventory is implied.
export const curatedCatalog = validateCuratedCatalog(listings);
