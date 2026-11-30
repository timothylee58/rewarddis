import Image from "next/image";
import { ArrowRight, Tag, type LucideIcon } from "lucide-react";
import type { Currency, Market } from "@/domain/contracts";
import { formatMoney } from "@/domain/discovery";

export function BudgetTag({
  amount,
  currency,
}: {
  amount: number;
  currency: Currency;
}) {
  return (
    <div className="budget-tag">
      <Tag aria-hidden="true" />
      <span>
        Item budget<strong>{formatMoney(amount, currency)}</strong>
      </span>
    </div>
  );
}

export function ChoiceRow({
  title,
  description,
  icon: Icon,
  disabled,
  onClick,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button className="choice-row" disabled={disabled} onClick={onClick}>
      <Icon aria-hidden="true" />
      <span className="choice-copy">
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </span>
      <ArrowRight aria-hidden="true" />
    </button>
  );
}

export function RewardStillLife() {
  return (
    <figure className="reward-still-life">
      <div className="still-life-objects" aria-hidden="true">
        <Image
          className="still-life-bottle"
          src="/images/rewards/bottle.webp"
          alt=""
          width={640}
          height={640}
          sizes="260px"
          priority
        />
        <Image
          className="still-life-notebook"
          src="/images/rewards/notebook.webp"
          alt=""
          width={640}
          height={640}
          sizes="280px"
          priority
        />
        <Image
          className="still-life-pouch"
          src="/images/rewards/pouch.webp"
          alt=""
          width={640}
          height={640}
          sizes="300px"
          priority
        />
      </div>
      <figcaption>
        Small things, everyday possibilities
        <br />
        <span>Illustrations from the demo collection</span>
      </figcaption>
    </figure>
  );
}

export function MarketPicker({
  id,
  market,
  disabled,
  onChange,
}: {
  id: string;
  market: Market;
  disabled: boolean;
  onChange: (market: Market) => void;
}) {
  return (
    <>
      <label htmlFor={id}>Shopping market &amp; currency</label>
      <select
        id={id}
        className="market-select"
        value={market}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as Market)}
      >
        <option value="SG">Singapore · SGD (S$)</option>
        <option value="MY">Malaysia · MYR (RM)</option>
      </select>
    </>
  );
}
