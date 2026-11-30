import { z } from "zod";
import type { MarketplaceClick, MarketplaceOffer } from "./marketplace";

export const marketSchema = z.enum(["SG", "MY"]);
export const currencySchema = z.enum(["SGD", "MYR"]);
export type Market = z.infer<typeof marketSchema>;
export type Currency = z.infer<typeof currencySchema>;
export const marketCurrency: Record<Market, Currency> = {
  SG: "SGD",
  MY: "MYR",
};

export const directionSchema = z.enum(["commute", "keepsake", "creative"]);
export const styleSchema = z.enum([
  "everyday_upgrade",
  "meaningful_keepsake",
  "new_experience",
]);
export const exclusionSchema = z.enum([
  "audio",
  "drinkware",
  "bags",
  "stationery",
  "accessories",
  "craft",
]);
export type Direction = z.infer<typeof directionSchema>;
export type Exclusion = z.infer<typeof exclusionSchema>;
export const preferencesSchema = z
  .object({
    occasion: z.string().trim().min(1).max(120),
    market: marketSchema,
    maxMinor: z.number().int().min(100).max(1_000_000),
    rewardStyle: styleSchema.nullable(),
    direction: directionSchema.nullable(),
    routine: z.enum(["compact", "practical", "creative", "any"]).nullable(),
    exclusions: z.array(exclusionSchema).max(6),
  })
  .strict();
export type Preferences = z.infer<typeof preferencesSchema>;
export const createSessionSchema = preferencesSchema
  .pick({ occasion: true, maxMinor: true, market: true })
  .extend({ market: marketSchema.default("SG") });
export const updateSessionSchema = z
  .object({
    version: z.number().int().positive(),
    preferences: preferencesSchema.partial(),
  })
  .strict()
  .superRefine((input, context) => {
    if (
      input.preferences.market !== undefined &&
      input.preferences.maxMinor === undefined
    ) {
      context.addIssue({
        code: "custom",
        path: ["preferences", "maxMinor"],
        message: "Enter a budget in the selected market's currency.",
      });
    }
  });
export const selectProductSchema = z
  .object({
    version: z.number().int().positive(),
    productId: z.string().min(1).max(80),
  })
  .strict();

export interface Product {
  id: string;
  title: string;
  description: string;
  merchant: string;
  category: Exclusion;
  directions: Direction[];
  attributes: string[];
  priceMinor: number;
  currency: Currency;
  market: Market;
  imageKey?: string;
  source?: "demo" | "curated";
  offers?: MarketplaceOffer[];
  active: boolean;
  availability: "in_stock" | "out_of_stock";
}
export interface Recommendation extends Product {
  checkedAt: string;
  rationale: string;
  evidenceTags: string[];
}
export interface RewardSession {
  id: string;
  version: number;
  stage:
    "reward_style" | "direction" | "routine" | "recommendations" | "selected";
  preferences: Preferences;
  recommendations: Recommendation[];
  selectedProductId: string | null;
  expiresAt: string;
  mode: "demo" | "curated";
  outboundClicks?: MarketplaceClick[];
}
