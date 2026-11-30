import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  createSessionSchema,
  updateSessionSchema,
  type Preferences,
  type RewardSession,
} from "../domain/contracts";
import {
  marketplaceClickSchema,
  marketplaceOfferSchema,
  type MarketplaceClickInput,
  type MarketplaceClick,
} from "../domain/marketplace";
import { eligible, recommend, stageFor } from "../domain/discovery";
import { catalogReader, type CatalogReader } from "./catalog";
import {
  MemorySessionRepository,
  type SessionEntry,
  type SessionRepository,
} from "./session-repository";

export class ServiceError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const TTL_MS = 30 * 60 * 1000;

/** Session rules shared by the local memory and Cloudflare D1 repositories. */
export class SessionService {
  constructor(
    private catalog: CatalogReader = catalogReader,
    private clock = () => new Date(),
    private repository: SessionRepository = new MemorySessionRepository(),
  ) {}

  async create(
    input: Pick<Preferences, "occasion" | "maxMinor"> &
      Partial<Pick<Preferences, "market">>,
  ) {
    const parsed = createSessionSchema.safeParse(input);
    if (!parsed.success)
      throw new ServiceError(
        400,
        "invalid_request",
        "Check your market and item budget.",
      );
    const token = randomBytes(32).toString("base64url");
    const session: RewardSession = {
      id: randomUUID(),
      version: 1,
      stage: "reward_style",
      mode: this.catalog.list().some((product) => product.source === "curated")
        ? "curated"
        : "demo",
      preferences: {
        ...parsed.data,
        rewardStyle: null,
        direction: null,
        routine: null,
        exclusions: [],
      },
      recommendations: [],
      selectedProductId: null,
      outboundClicks: [],
      expiresAt: new Date(this.clock().getTime() + TTL_MS).toISOString(),
    };
    if (
      !(await this.repository.create(
        { session, tokenHash: hash(token) },
        this.clock().getTime(),
      ))
    ) {
      throw new ServiceError(
        503,
        "capacity",
        "Demo capacity reached. Try again later.",
      );
    }
    return { session: structuredClone(session), token };
  }

  private async authorized(
    id: string,
    token: string | undefined,
  ): Promise<SessionEntry> {
    const entry = token ? await this.repository.read(id) : undefined;
    if (
      !entry ||
      !token ||
      hash(token) !== entry.tokenHash ||
      Date.parse(entry.session.expiresAt) <= this.clock().getTime()
    ) {
      throw new ServiceError(
        404,
        "session_not_found",
        "This session is unavailable or expired. Start a new discovery.",
      );
    }
    // Sessions created before the SG/MY rollout were explicitly SGD-only.
    entry.session.preferences.market ??= "SG";
    entry.session.outboundClicks ??= [];
    return entry;
  }

  private version(session: RewardSession, expected: number) {
    if (session.version !== expected)
      throw new ServiceError(
        409,
        "stale_version",
        "Your discovery changed in another tab. Reload and try again.",
      );
    if (session.version >= 200)
      throw new ServiceError(
        429,
        "turn_limit",
        "This demo session has reached its limit. Start a new discovery.",
      );
  }

  async read(id: string, token: string | undefined) {
    return structuredClone((await this.authorized(id, token)).session);
  }

  private async save(
    entry: SessionEntry,
    expected: number,
    token: string | undefined,
  ) {
    if (
      !(await this.repository.update(entry, expected, this.clock().getTime()))
    ) {
      await this.authorized(entry.session.id, token);
      throw new ServiceError(
        409,
        "stale_version",
        "Your discovery changed in another tab. Reload and try again.",
      );
    }
    return structuredClone(entry.session);
  }

  async update(
    id: string,
    token: string | undefined,
    expected: number,
    patch: Partial<Preferences>,
  ) {
    const entry = await this.authorized(id, token);
    const { session } = entry;
    this.version(session, expected);
    if (
      !updateSessionSchema.safeParse({ version: expected, preferences: patch })
        .success
    ) {
      throw new ServiceError(
        400,
        "invalid_request",
        "Enter a budget in the selected market’s currency.",
      );
    }
    const preferences = { ...session.preferences, ...patch };
    // Clearing/changing earlier answers invalidates dependent selections.
    if (
      patch.rewardStyle !== undefined &&
      patch.rewardStyle !== session.preferences.rewardStyle
    ) {
      preferences.direction = null;
      preferences.routine = null;
    } else if (
      patch.direction !== undefined &&
      patch.direction !== session.preferences.direction
    ) {
      preferences.routine = null;
    }
    const stage = stageFor(preferences);
    const recommendations =
      stage === "recommendations"
        ? recommend(this.catalog.list(), preferences, this.clock())
        : [];
    Object.assign(session, {
      preferences,
      stage,
      recommendations,
      selectedProductId: null,
      version: session.version + 1,
    });
    return this.save(entry, expected, token);
  }

  async select(
    id: string,
    token: string | undefined,
    expected: number,
    productId: string,
  ) {
    const entry = await this.authorized(id, token);
    const { session } = entry;
    this.version(session, expected);
    const shown = session.recommendations.find(
      (product) => product.id === productId,
    );
    const raw = this.catalog.list().find((product) => product.id === productId);
    const fresh = raw
      ? recommend([raw], session.preferences, this.clock())[0]
      : undefined;
    if (
      !shown ||
      !fresh ||
      !eligible(fresh, session.preferences, this.clock())
    ) {
      throw new ServiceError(
        409,
        "product_unavailable",
        "That item is no longer an eligible option. Refresh your matches.",
      );
    }
    if (shown.priceMinor !== fresh.priceMinor) {
      throw new ServiceError(
        409,
        "price_changed",
        "The price changed. Refresh your matches before selecting again.",
      );
    }
    const verified = recommend([fresh], session.preferences, this.clock())[0];
    session.recommendations = session.recommendations.map((product) =>
      product.id === productId ? verified : product,
    );
    session.selectedProductId = productId;
    session.stage = "selected";
    session.version += 1;
    return this.save(entry, expected, token);
  }

  async recordClick(
    id: string,
    token: string | undefined,
    input: MarketplaceClickInput,
  ) {
    if (!marketplaceClickSchema.safeParse(input).success)
      throw new ServiceError(
        400,
        "invalid_request",
        "Check the marketplace choice.",
      );
    const entry = await this.authorized(id, token);
    const { session } = entry;
    const events = session.outboundClicks ?? [];
    const existing = events.find((event) => event.eventId === input.eventId);
    if (
      existing &&
      (existing.productId !== input.productId ||
        existing.offerId !== input.offerId)
    ) {
      throw new ServiceError(
        409,
        "event_conflict",
        "This click identifier already belongs to another choice.",
      );
    }
    if (!existing) this.version(session, input.version);
    const rank = session.recommendations.findIndex(
      (product) => product.id === input.productId,
    );
    const shown = session.recommendations[rank];
    const shownOffer = shown?.offers?.find(
      (offer) => offer.id === input.offerId,
    );
    const raw = this.catalog
      .list()
      .find((product) => product.id === input.productId);
    const fresh = raw
      ? recommend([raw], session.preferences, this.clock())[0]
      : undefined;
    const offer = fresh?.offers?.find(
      (candidate) => candidate.id === input.offerId,
    );
    if (
      rank < 0 ||
      rank >= 3 ||
      !shownOffer ||
      !offer ||
      fresh?.source !== "curated" ||
      !marketplaceOfferSchema.safeParse(offer).success
    ) {
      throw new ServiceError(
        409,
        "offer_unavailable",
        "That marketplace listing is unavailable or needs a fresh check. Refresh your matches.",
      );
    }
    if (
      offer.priceMinor !== shownOffer.priceMinor ||
      offer.merchant !== shownOffer.merchant ||
      offer.url !== shownOffer.url ||
      offer.affiliate !== shownOffer.affiliate
    ) {
      throw new ServiceError(
        409,
        "offer_changed",
        "That marketplace offer changed. Refresh your matches before opening it.",
      );
    }
    if (existing)
      return {
        session: structuredClone(session),
        destination: offer.url,
        event: existing,
      };
    if (events.length >= 50)
      throw new ServiceError(
        429,
        "click_limit",
        "This session has reached its marketplace visit limit.",
      );
    const event: MarketplaceClick = {
      eventId: input.eventId,
      productId: input.productId,
      offerId: offer.id,
      provider: offer.provider,
      market: offer.market,
      currency: offer.currency,
      priceMinor: offer.priceMinor,
      rank: rank + 1,
      recommendationVersion: input.version,
      createdAt: this.clock().toISOString(),
      affiliate: offer.affiliate,
    };
    session.outboundClicks = [...events, event];
    session.version += 1;
    const saved = await this.save(entry, input.version, token);
    return { session: saved, destination: offer.url, event };
  }

  async delete(id: string, token: string | undefined) {
    const entry = await this.authorized(id, token);
    if (
      !(await this.repository.delete(
        id,
        entry.tokenHash,
        this.clock().getTime(),
      ))
    ) {
      throw new ServiceError(
        404,
        "session_not_found",
        "This session is unavailable or expired. Start a new discovery.",
      );
    }
  }
}
