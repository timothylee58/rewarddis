"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  Direction,
  Exclusion,
  Market,
  Preferences,
  RewardSession,
} from "@/domain/contracts";
import { marketCurrency } from "@/domain/contracts";
import { formatMoney, parseMoney } from "@/domain/discovery";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Gift,
  Leaf,
  Package,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  TrainFront,
  type LucideIcon,
} from "lucide-react";
import {
  BudgetTag,
  ChoiceRow,
  MarketPicker,
  RewardStillLife,
} from "./discovery-parts";
import { RewardCard } from "./reward-card";

const sessionKey = "rewarddis-session-id";
const categories: Exclusion[] = [
  "audio",
  "drinkware",
  "bags",
  "stationery",
  "accessories",
  "craft",
];
const styleOptions = [
  {
    id: "meaningful_keepsake",
    title: "A keepsake",
    text: "Something to remember this moment by",
    icon: Bookmark,
  },
  {
    id: "everyday_upgrade",
    title: "An everyday upgrade",
    text: "Something useful for a familiar routine",
    icon: Leaf,
  },
  {
    id: "new_experience",
    title: "A new interest",
    text: "A starting point for something creative",
    icon: Palette,
  },
] as const;
const directions: {
  id: Direction;
  title: string;
  text: string;
  icon: LucideIcon;
}[] = [
  {
    id: "keepsake",
    title: "Mark the moment",
    text: "Small keepsakes and journals",
    icon: Gift,
  },
  {
    id: "commute",
    title: "Make the commute better",
    text: "Useful things for your everyday journey",
    icon: TrainFront,
  },
  {
    id: "creative",
    title: "Try a creative ritual",
    text: "Supplies for making something of your own",
    icon: Palette,
  },
];

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new ApiError(
      data?.error?.message ?? "Please try again.",
      response.status,
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export function Discovery() {
  const [session, setSession] = useState<RewardSession | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [occasion, setOccasion] = useState("A little celebration");
  const [budget, setBudget] = useState("150");
  const [market, setMarket] = useState<Market>("SG");
  const currency = marketCurrency[market];
  const symbol = currency === "SGD" ? "S$" : "RM";
  const heading = useRef<HTMLHeadingElement>(null);

  function accept(next: RewardSession) {
    setSession(next);
    setMarket(next.preferences.market ?? "SG");
    setBudget((next.preferences.maxMinor / 100).toFixed(2));
    try {
      sessionStorage.setItem(sessionKey, next.id);
    } catch {
      /* In-tab use still works if storage is blocked. */
    }
  }

  useEffect(() => {
    let alive = true;
    async function resume() {
      try {
        const id = sessionStorage.getItem(sessionKey);
        if (id) {
          const saved = await request<RewardSession>(
            `/api/v1/reward-sessions/${id}`,
          );
          if (alive) accept(saved);
        }
      } catch {
        if (alive)
          setError(
            "Your previous session is unavailable. You can start a new discovery.",
          );
        try {
          sessionStorage.removeItem(sessionKey);
        } catch {
          /* Optional browser storage. */
        }
      } finally {
        if (alive) setBusy(false);
      }
    }
    void resume();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (session) heading.current?.focus({ preventScroll: true });
  }, [session?.stage]);

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again.",
      );
      if (caught instanceof ApiError && caught.status === 409 && session) {
        try {
          accept(
            await request<RewardSession>(
              `/api/v1/reward-sessions/${session.id}`,
            ),
          );
        } catch {
          /* Retain the visible error. */
        }
      }
    } finally {
      setBusy(false);
    }
  }

  function patch(preferences: Partial<Preferences>) {
    if (!session) return;
    return perform(async () =>
      accept(
        await request<RewardSession>(
          `/api/v1/reward-sessions/${session.id}`,
          "PATCH",
          { version: session.version, preferences },
        ),
      ),
    );
  }

  function begin(event: FormEvent) {
    event.preventDefault();
    const maxMinor = parseMoney(budget);
    if (maxMinor === null) {
      setError(
        `Enter a budget from ${symbol}1 to ${symbol}10,000, with up to two decimal places.`,
      );
      return;
    }
    void perform(async () =>
      accept(
        await request<RewardSession>("/api/v1/reward-sessions", "POST", {
          occasion,
          maxMinor,
          market,
        }),
      ),
    );
  }

  function refineBudget(event: FormEvent) {
    event.preventDefault();
    const maxMinor = parseMoney(budget);
    if (maxMinor === null) {
      setError(
        `Enter a budget from ${symbol}1 to ${symbol}10,000, with up to two decimal places.`,
      );
      return;
    }
    void patch({ maxMinor, market });
  }

  function restart() {
    void perform(async () => {
      if (session) {
        try {
          await request(`/api/v1/reward-sessions/${session.id}`, "DELETE");
        } catch (caught) {
          if (!(caught instanceof ApiError && caught.status === 404))
            throw caught;
        }
      }
      try {
        sessionStorage.removeItem(sessionKey);
      } catch {
        /* Optional browser storage. */
      }
      setSession(null);
      setBudget(market === "SG" ? "150" : "");
      setOccasion("A little celebration");
    });
  }

  const stage = session?.stage;
  const step = !session
    ? 0
    : stage === "reward_style"
      ? 1
      : stage === "direction"
        ? 2
        : stage === "routine"
          ? 3
          : 4;
  const selected = session?.recommendations.find(
    (product) => product.id === session.selectedProductId,
  );

  const hasResults = stage === "recommendations" || stage === "selected";
  const stepNames = [
    "Your occasion",
    "Reward style",
    "A direction",
    "The details",
    "Your matches",
  ];

  return (
    <>
      <a className="skip" href="#discovery">
        Skip to discovery
      </a>
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="RewardDis home">
          rewarddis<span aria-hidden="true">.</span>
        </a>
        <span className="header-note">A little something for you</span>
        <span className="demo-label">
          {session?.mode === "curated" ? "Catalog discovery" : "Discovery demo"}
        </span>
      </header>

      <main
        id="discovery"
        className={
          hasResults ? "discovery-layout has-results" : "discovery-layout"
        }
      >
        <section className="intro">
          <h1>
            {hasResults ? (
              <>
                Your reward, <span>your way</span>
              </>
            ) : (
              <>
                Find a reward <span>that fits you</span>
              </>
            )}
          </h1>
          <p className="intro-copy">
            {hasResults
              ? "A few possibilities, chosen around your occasion, preferences and item budget."
              : "A small milestone or a simple pick-me-up. Start with an occasion and a budget. We’ll help you narrow it down."}
          </p>
          {!hasResults && <RewardStillLife />}
          {hasResults && session && (
            <div className="discovery-summary">
              <BudgetTag
                amount={session.preferences.maxMinor}
                currency={marketCurrency[session.preferences.market ?? "SG"]}
              />
              <dl>
                <div>
                  <dt>Your occasion</dt>
                  <dd>{session.preferences.occasion}</dd>
                </div>
                <div>
                  <dt>Your direction</dt>
                  <dd>
                    {
                      directions.find(
                        (item) => item.id === session.preferences.direction,
                      )?.title
                    }
                  </dd>
                </div>
                {session.preferences.exclusions.length > 0 && (
                  <div>
                    <dt>Leaving out</dt>
                    <dd>{session.preferences.exclusions.join(", ")}</dd>
                  </div>
                )}
              </dl>
              <p className="fine-print">
                Your budget covers the item only. Delivery and tax are not
                included.
              </p>
            </div>
          )}
        </section>

        <section
          className="workspace"
          aria-label="Guided reward discovery"
          aria-busy={busy}
        >
          <div className="journey-progress">
            <div className="progress-label">
              <span>{stepNames[step]}</span>
              <span>Step {step + 1} of 5</span>
            </div>
            <div className="progress-track" aria-hidden="true">
              <div style={{ transform: `scaleX(${(step + 1) / 5})` }} />
            </div>
          </div>
          {error && (
            <div className="error" role="alert">
              <p>{error}</p>
            </div>
          )}
          <div className="status-line" role="status">
            {busy
              ? "Updating your discovery…"
              : "Discovery preview · No in-app purchases"}
          </div>

          {!session ? (
            <form onSubmit={begin} className="occasion-form">
              <h2 ref={heading} tabIndex={-1}>
                What’s the occasion?
              </h2>
              <p className="section-description">
                A milestone, a new beginning, or just because
              </p>
              <div className="field">
                <label htmlFor="occasion">Your occasion</label>
                <input
                  id="occasion"
                  maxLength={120}
                  required
                  value={occasion}
                  onChange={(event) => setOccasion(event.target.value)}
                  disabled={busy}
                  autoComplete="off"
                />
              </div>
              <div className="field">
                <MarketPicker
                  id="market"
                  market={market}
                  disabled={busy}
                  onChange={(next) => {
                    setMarket(next);
                    setBudget("");
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="budget">Maximum item budget ({currency})</label>
                <div className="money-input">
                  <span aria-hidden="true">{symbol}</span>
                  <input
                    id="budget"
                    inputMode="decimal"
                    required
                    value={budget}
                    onChange={(event) => setBudget(event.target.value)}
                    aria-describedby="budget-note"
                    disabled={busy}
                  />
                </div>
                <p id="budget-note" className="field-help">
                  Enter an amount in {currency}. Delivery and tax are not
                  included.
                </p>
              </div>
              <button
                className="button button-primary"
                disabled={busy || !occasion.trim()}
              >
                Find my reward
                <ArrowRight aria-hidden="true" />
              </button>
              <p className="form-note">
                You can change your budget or preferences at any step
              </p>
            </form>
          ) : (
            <>
              {!hasResults && (
                <div className="session-context">
                  <span className="occasion-context">
                    {session.preferences.occasion}
                  </span>
                  <BudgetTag
                    amount={session.preferences.maxMinor}
                    currency={
                      marketCurrency[session.preferences.market ?? "SG"]
                    }
                  />
                </div>
              )}

              {stage === "reward_style" && (
                <>
                  <h2 ref={heading} tabIndex={-1}>
                    What would feel like a reward?
                  </h2>
                  <p className="section-description">
                    Choose the kind of thing you have in mind
                  </p>
                  <div className="choices">
                    {styleOptions.map((option) => (
                      <ChoiceRow
                        key={option.id}
                        title={option.title}
                        description={option.text}
                        icon={option.icon}
                        disabled={busy}
                        onClick={() => void patch({ rewardStyle: option.id })}
                      />
                    ))}
                  </div>
                </>
              )}

              {stage === "direction" && (
                <>
                  <h2 ref={heading} tabIndex={-1}>
                    Where shall we start?
                  </h2>
                  <p className="section-description">
                    Three ideas to help you find your direction
                  </p>
                  <div className="choices">
                    {[...directions]
                      .sort((a, b) => {
                        const preferred =
                          session.preferences.rewardStyle === "everyday_upgrade"
                            ? "commute"
                            : session.preferences.rewardStyle ===
                                "meaningful_keepsake"
                              ? "keepsake"
                              : "creative";
                        return (
                          Number(b.id === preferred) -
                          Number(a.id === preferred)
                        );
                      })
                      .map((option) => (
                        <ChoiceRow
                          key={option.id}
                          title={option.title}
                          description={option.text}
                          icon={option.icon}
                          disabled={busy}
                          onClick={() => void patch({ direction: option.id })}
                        />
                      ))}
                  </div>
                  <p className="section-note">
                    These are ideas to explore. This collection includes
                    physical items, not experience bookings.
                  </p>
                </>
              )}

              {stage === "routine" && (
                <>
                  <h2 ref={heading} tabIndex={-1}>
                    What matters most to you?
                  </h2>
                  <p className="section-description">
                    One last detail to help us narrow the options
                  </p>
                  <div className="choices">
                    {[
                      {
                        id: "compact",
                        title: "Small and easy to carry",
                        icon: Package,
                      },
                      {
                        id: "practical",
                        title: "Useful in my daily routine",
                        icon: Leaf,
                      },
                      {
                        id: "creative",
                        title: "Room for a little creativity",
                        icon: Palette,
                      },
                    ].map((option) => (
                      <ChoiceRow
                        key={option.id}
                        title={option.title}
                        icon={option.icon}
                        disabled={busy}
                        onClick={() =>
                          void patch({
                            routine: option.id as Preferences["routine"],
                          })
                        }
                      />
                    ))}
                  </div>
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => void patch({ routine: "any" })}
                  >
                    Skip and show me options
                    <ArrowRight aria-hidden="true" />
                  </button>
                </>
              )}

              {hasResults && (
                <>
                  <h2 ref={heading} tabIndex={-1}>
                    {selected
                      ? "A reward, picked by you"
                      : session.recommendations.length
                        ? "A few things that fit"
                        : "No matches this time"}
                  </h2>
                  <p className="section-description">
                    {session.recommendations.length === 3
                      ? "Three items within your budget"
                      : session.recommendations.length
                        ? `Just ${session.recommendations.length} ${session.recommendations.length === 1 ? "item fits" : "items fit"} your preferences. Adjust your budget or exclusions to explore more.`
                        : "Try a different budget or remove an exclusion below"}
                  </p>
                  <div className="products">
                    {session.recommendations.map((product) => (
                      <RewardCard
                        key={product.id}
                        product={product}
                        selected={product.id === selected?.id}
                        busy={busy}
                        onMarketplace={(offerId) =>
                          void perform(async () => {
                            const result = await request<{
                              session: RewardSession;
                              destination: string;
                            }>(
                              `/api/v1/reward-sessions/${session.id}/clicks`,
                              "POST",
                              {
                                version: session.version,
                                productId: product.id,
                                offerId,
                                eventId: crypto.randomUUID(),
                              },
                            );
                            accept(result.session);
                            window.location.assign(result.destination);
                          })
                        }
                        onSelect={() =>
                          void perform(async () =>
                            accept(
                              await request<RewardSession>(
                                `/api/v1/reward-sessions/${session.id}/selection`,
                                "POST",
                                {
                                  version: session.version,
                                  productId: product.id,
                                },
                              ),
                            ),
                          )
                        }
                      />
                    ))}
                  </div>
                  {!session.recommendations.some(
                    (product) => product.offers?.length,
                  ) && (
                    <p className="field-help">
                      {session.mode === "curated"
                        ? "No eligible marketplace links are available. Refresh matches or adjust your preferences."
                        : "Marketplace links are not connected for demo items."}
                    </p>
                  )}
                  {session.outboundClicks &&
                    session.outboundClicks.length > 0 && (
                      <p className="field-help">
                        Outbound clicks: {session.outboundClicks.length}. A
                        click does not confirm a purchase.
                      </p>
                    )}
                  {selected && (
                    <section
                      className="selection-summary"
                      role="status"
                      aria-label="Your selection"
                    >
                      <div className="selection-heading">
                        <Check aria-hidden="true" />
                        <h3>Your pick</h3>
                        <span>
                          {selected.source === "curated"
                            ? "Your selection"
                            : "Demo selection"}
                        </span>
                      </div>
                      <div className="selection-item">
                        <span>
                          {selected.title}
                          <small>Quantity 1</small>
                        </span>
                        <strong>
                          {formatMoney(selected.priceMinor, selected.currency)}
                        </strong>
                      </div>
                      <p>Item subtotal only. Delivery and tax are unknown.</p>
                      <p>
                        Nothing is reserved or purchased. There is no in-app
                        checkout.
                      </p>
                    </section>
                  )}
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => void patch({})}
                  >
                    <RefreshCw aria-hidden="true" />
                    Refresh matches
                  </button>
                </>
              )}

              <details className="refinements">
                <summary>
                  <SlidersHorizontal aria-hidden="true" />
                  <span>Market, budget &amp; exclusions</span>
                  <ChevronDown aria-hidden="true" />
                </summary>
                <div className="refinement-body">
                  <form onSubmit={refineBudget}>
                    <MarketPicker
                      id="refine-market"
                      market={market}
                      disabled={busy}
                      onChange={(next) => {
                        setMarket(next);
                        setBudget("");
                      }}
                    />
                    <p className="field-help market-help">
                      Changing market requires a new budget. No currency
                      conversion is applied.
                    </p>
                    <label htmlFor="refine-budget">
                      Maximum item budget ({currency})
                    </label>
                    <div className="inline-form">
                      <div className="money-input">
                        <span aria-hidden="true">{symbol}</span>
                        <input
                          id="refine-budget"
                          inputMode="decimal"
                          required
                          value={budget}
                          onChange={(event) => setBudget(event.target.value)}
                          disabled={busy}
                        />
                      </div>
                      <button
                        className="button button-secondary"
                        disabled={busy}
                      >
                        Update
                      </button>
                    </div>
                  </form>
                  <fieldset disabled={busy}>
                    <legend>Leave these categories out</legend>
                    <div className="exclusions-grid">
                      {categories.map((category) => (
                        <label className="checkbox" key={category}>
                          <input
                            type="checkbox"
                            checked={session.preferences.exclusions.includes(
                              category,
                            )}
                            onChange={(event) =>
                              void patch({
                                exclusions: event.target.checked
                                  ? [
                                      ...session.preferences.exclusions,
                                      category,
                                    ]
                                  : session.preferences.exclusions.filter(
                                      (item) => item !== category,
                                    ),
                              })
                            }
                          />
                          <span>
                            {category === "audio" ? "Audio" : category}
                            <small>
                              {category === "audio"
                                ? "Headphones, earbuds, speakers"
                                : ""}
                            </small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <p className="field-help">
                    Exclusions stay in place when you change your budget or
                    direction
                  </p>
                </div>
              </details>
              <div className="session-actions">
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => void patch({ rewardStyle: null })}
                >
                  Change reward style
                </button>
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={restart}
                >
                  Delete session &amp; start over
                </button>
              </div>
            </>
          )}

          <details className="demo-disclosure">
            <summary>About this demo</summary>
            <p>
              Demo products, prices and illustrations are fictional. Marketplace
              links appear only for configured catalog listings. No AI service
              or in-app payments are connected. Sessions and their visit history
              expire after 30 minutes; you can delete them at any time.
            </p>
          </details>
        </section>
      </main>
      <footer>
        <span>RewardDis · Discover my reward</span>
        <span>Singapore · SGD / Malaysia · MYR</span>
      </footer>
    </>
  );
}
