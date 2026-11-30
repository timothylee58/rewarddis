"use client";

import { useState } from "react";
import Image from "next/image";
import { Tag } from "lucide-react";
import type { Market, Preferences, Product } from "@/domain/contracts";
import { marketCurrency } from "@/domain/contracts";
import { formatMoney, recommend } from "@/domain/discovery";

const previewPreferences: Preferences = {
  occasion: "A little celebration",
  market: "SG",
  maxMinor: 4000,
  rewardStyle: "everyday_upgrade",
  direction: "commute",
  routine: "practical",
  exclusions: [],
};

export function LandingPreview({ catalog }: { catalog: readonly Product[] }) {
  const [budget, setBudget] = useState(4000);
  const [market, setMarket] = useState<Market>("SG");
  const currency = marketCurrency[market];
  const [excludeAudio, setExcludeAudio] = useState(false);
  const products = recommend(
    catalog,
    {
      ...previewPreferences,
      market,
      maxMinor: budget,
      exclusions: excludeAudio ? ["audio"] : [],
    },
    // No fresh inventory claim: this preview uses the fictional catalog only.
    new Date(0),
  );

  return (
    <div
      className="app ui app-frame reward-preview"
      data-visual
      aria-label="Interactive reward collection"
    >
      <div className="preview-bar">
        <span className="preview-wordmark">rewarddis.</span>
        <select
          className="market-select preview-market"
          aria-label="Demo market and currency"
          value={market}
          onChange={(event) => {
            const next = event.target.value as Market;
            setMarket(next);
            setBudget(next === "SG" ? 4000 : 12000);
          }}
        >
          <option value="SG">SG · SGD</option>
          <option value="MY">MY · MYR</option>
        </select>
      </div>
      <div className="preview-body">
        <div className="preview-preferences">
          <h3>Your everyday upgrade</h3>
          <p>Direction: make the commute better</p>
          <fieldset className="preview-budget">
            <legend>
              <Tag aria-hidden="true" /> Try an item budget
            </legend>
            <div className="budget-options">
              {(market === "SG"
                ? [2000, 4000, 10000]
                : [6000, 12000, 30000]
              ).map((amount) => (
                <button
                  key={amount}
                  type="button"
                  aria-pressed={budget === amount}
                  onClick={() => setBudget(amount)}
                >
                  {currency === "SGD" ? "S$" : "RM"}
                  {amount / 100}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="preview-exclusion">
            <input
              type="checkbox"
              checked={excludeAudio}
              onChange={(event) => setExcludeAudio(event.target.checked)}
            />
            <span>Leave out audio</span>
          </label>
        </div>
        <div className="preview-results">
          <p
            className="preview-count"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {products.length} {products.length === 1 ? "match" : "matches"} at{" "}
            {formatMoney(budget, currency)} or less
          </p>
          <div
            className={`preview-items${products.length === 1 ? " preview-items--single" : ""}`}
          >
            {products.map((product) => (
              <article className="preview-item" key={product.id}>
                <div className="preview-item-image">
                  <Image
                    src={`/images/rewards/${product.imageKey ?? product.id.replace("demo-", "")}.webp`}
                    alt={`Illustration of ${product.title.toLowerCase()}`}
                    width={640}
                    height={640}
                    sizes="(max-width: 639px) 72px, (max-width: 1023px) 180px, (max-width: 1279px) 160px, 300px"
                  />
                </div>
                <div className="preview-item-copy">
                  <h4>{product.title}</h4>
                  <p className="preview-price">
                    {formatMoney(product.priceMinor, product.currency)}
                  </p>
                  <p className="preview-item-reason">
                    {product.attributes.includes("practical")
                      ? "For your daily routine"
                      : "Small enough to take along"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
