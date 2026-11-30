import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import type { Recommendation } from "@/domain/contracts";
import { formatMoney } from "@/domain/discovery";

// Image-well / title / price composition informed by Delta Components'
// Product Card on 21st. Adapted to RewardDis facts and explicit selection.
// https://21st.dev/@deltacomponents/components/product-card
const artwork: Record<string, { file: string; alt: string }> = {
  "demo-notebook": {
    file: "notebook",
    alt: "Illustration of an orange pocket notebook",
  },
  "demo-pouch": {
    file: "pouch",
    alt: "Illustration of a green essentials pouch",
  },
  "demo-bottle": {
    file: "bottle",
    alt: "Illustration of a yellow reusable bottle",
  },
  "demo-headphones": {
    file: "headphones",
    alt: "Illustration of charcoal headphones",
  },
  "demo-keyring": {
    file: "keyring",
    alt: "Illustration of a brass keyring with a terracotta tab",
  },
  "demo-journal": {
    file: "journal",
    alt: "Illustration of a green memory journal",
  },
  "demo-paint": {
    file: "paint",
    alt: "Illustration of a watercolour starter set",
  },
};

export function RewardCard({
  product,
  selected,
  busy,
  onSelect,
  onMarketplace,
}: {
  product: Recommendation;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  onMarketplace: (offerId: string) => void;
}) {
  const art =
    artwork[product.imageKey ? `demo-${product.imageKey}` : product.id];
  const curated = product.source === "curated";
  return (
    <article
      className={`reward-card${selected ? " is-selected" : ""}`}
      aria-labelledby={`title-${product.id}`}
    >
      <div className="product-image-well">
        {art && (
          <Image
            src={`/images/rewards/${art.file}.webp`}
            alt={art.alt}
            width={640}
            height={640}
            sizes="(max-width: 600px) 88vw, (max-width: 1100px) 40vw, 25vw"
          />
        )}
        {!art && (
          <p className="product-image-note">
            See the marketplace for product photos
          </p>
        )}
        {selected && (
          <span className="selection-marker">
            <Check aria-hidden="true" /> Selected
          </span>
        )}
      </div>
      <div className="product-content">
        <p className="product-category">{product.category}</p>
        <div className="product-title-row">
          <h3 id={`title-${product.id}`}>{product.title}</h3>
          <p className="price">
            {formatMoney(product.priceMinor, product.currency)}
          </p>
        </div>
        <p className="product-description">{product.description}</p>
        <p className="fit-note">{product.rationale}</p>
        <details className="product-facts">
          <summary>
            {curated
              ? "Listing source & details"
              : "Demo availability & details"}
          </summary>
          <p>
            {product.merchant} ·{" "}
            {product.availability === "in_stock"
              ? curated
                ? "Recorded as in stock"
                : "In stock in the demo"
              : curated
                ? "Recorded as unavailable"
                : "Unavailable in the demo"}
          </p>
          <p>
            {curated ? "Recommendation checked" : "Fixture checked"}{" "}
            <time dateTime={product.checkedAt}>
              {new Date(product.checkedAt).toLocaleTimeString(
                product.market === "MY" ? "en-MY" : "en-SG",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Singapore",
                },
              )}
            </time>{" "}
            UTC+8
          </p>
          <p>
            {curated
              ? "Confirm current price, stock and delivery on the marketplace."
              : "Illustrative image of a fictional item"}
          </p>
          {curated && art && (
            <p>
              Representative illustration; see the listing for actual product
              photos.
            </p>
          )}
        </details>
        <button
          className={`button ${selected ? "button-selected" : "button-secondary"}`}
          disabled={busy || selected}
          onClick={onSelect}
          aria-label={
            selected ? `${product.title} selected` : `Choose ${product.title}`
          }
        >
          {selected ? "Selected" : "Choose this item"}
          {selected ? (
            <Check aria-hidden="true" />
          ) : (
            <ArrowRight aria-hidden="true" />
          )}
        </button>
        {product.offers && product.offers.length > 0 && (
          <div className="marketplace-actions">
            {product.offers.map((offer) => (
              <div key={offer.id}>
                <button
                  className="button button-secondary"
                  disabled={busy}
                  onClick={() => onMarketplace(offer.id)}
                  aria-label={`View ${product.title} on ${offer.provider === "shopee" ? "Shopee" : "Lazada"} at ${formatMoney(offer.priceMinor, offer.currency)}${offer.affiliate ? ", affiliate link" : ""}`}
                >
                  {offer.provider === "shopee" ? "Shopee" : "Lazada"} ·{" "}
                  {formatMoney(offer.priceMinor, offer.currency)}
                  <ArrowRight aria-hidden="true" />
                </button>
                <p className="field-help">
                  {offer.merchant} ·{" "}
                  {offer.affiliate &&
                    "Affiliate link · We may earn a commission. "}
                  Listing checked{" "}
                  <time dateTime={offer.verifiedAt}>
                    {new Date(offer.verifiedAt).toLocaleString(
                      product.market === "MY" ? "en-MY" : "en-SG",
                      {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "Asia/Singapore",
                      },
                    )}
                  </time>{" "}
                  UTC+8
                </p>
              </div>
            ))}
            <p className="field-help">
              Opening this link records an outbound click, not a purchase.
              Purchases happen on the marketplace.
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
