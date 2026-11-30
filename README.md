# RewardDis — Discover My Reward

RewardDis helps someone turn an occasion and a budget into up to three thoughtful product choices. The shopper chooses a direction, explains what fits their routine, excludes unwanted categories, and stays in control of the next action.

**Current release direction:** Singapore listings priced in **SGD** and Malaysia listings priced in **MYR**, followed by an explicit handoff to **Shopee or Lazada**. Track outbound product clicks first; add provider-confirmed affiliate conversions only after the relevant access and reporting integration exist.

Existing public demo: [rewarddis.timothylee-lyy.workers.dev](https://rewarddis.timothylee-lyy.workers.dev). The SG/MY and referral foundation described here is a local code update; this README does not claim that the existing public deployment has been updated.

## 1. Specification and implementation status

This document consolidates the [original PRD and target architecture](PRD-and-Architecture.md), the [delivery scope](docs/PRD.md), and the [implemented architecture](docs/ARCHITECTURE.md). The user approved this extension on **30 November 2026**:

1. Native market pricing: `SG → SGD`, `MY → MYR`.
2. Track product clicks and affiliate referrals for the three recommendations.
3. Deliver the full specification and a working currency/tracking foundation.

This intentionally revises two original MVP boundaries: marketplace aggregation is now in scope for approved Shopee/Lazada listings, and the first commerce action is an external marketplace handoff. The original merchant-owned cart and hosted checkout remain a future option. The original PRD is preserved as historical design context rather than silently rewritten.

| Capability                               | Current foundation                                                                 | Remaining work                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Landing and discovery                    | Responsive landing, interactive preview, structured guided journey                 | Usability study and measured quality baseline                |
| Markets and money                        | SG/SGD and MY/MYR; integer minor units; explicit budget re-entry on market change  | Optional FX estimates and cross-border fulfillment           |
| Recommendations                          | Hard filters, exclusions, deterministic ranking, up to three products              | Larger verified catalog and richer ranking evaluation        |
| Catalog                                  | Separate native-priced fictional fixtures; validated curated-listing configuration | Operator-supplied real listings and approved provider feeds  |
| Marketplace handoff                      | Server-resolved Shopee/Lazada offers and explicit click endpoint                   | Approved live links and provider account setup               |
| Click reporting                          | Owner-scoped events and counts within the 30-minute discovery session              | Durable aggregate analytics with a separate retention policy |
| Affiliate attribution                    | Affiliate metadata/disclosure and link validation foundation                       | Provider-confirmed conversion ingestion and reconciliation   |
| Persistence                              | Local memory; Cloudflare Worker + shared D1 repository                             | Scheduled cleanup and production abuse controls              |
| Natural-language AI                      | Not connected; structured choices and evidence templates work without a model      | Responses API adapter and human-reviewed evaluations         |
| Price watches, orders, delivery, payment | Not implemented                                                                    | Separate authorized integrations and product decisions       |

The default products, prices, merchants and availability are fictional. Generated illustrations are demo artwork, not merchant photography. Empty marketplace configuration means no live referral buttons for those demo items.

## 2. Product goals and boundaries

The primary user knows why they want a reward but does not know what to buy. A second user already has a direction and wants to avoid duplicates or unsuitable items. Both need clear prices, few meaningful choices, useful explanations, and an easy way to change their mind.

The first release should:

- Turn an occasion and item budget into three useful inspiration directions.
- Preserve the shopper's market, budget, exclusions and stated preferences throughout refinement.
- Present three eligible, meaningfully different products when three exist; explain sparse results honestly.
- Keep product facts separate from the explanation of fit.
- Make marketplace navigation deliberate, attributable and understandable.
- Support anonymous use, expiry and deletion without requiring financial or personal details.

The app does not analyze income, suggest borrowing, infer affordability, place orders, guarantee satisfaction, or claim that a click is a purchase. Launch catalog ownership, allowed product categories, support responsibilities and commercial arrangements must be settled before a real catalog pilot.

## 3. Shopper journey

1. **Choose market:** Singapore / SGD or Malaysia / MYR. This selects the eligible local catalog and the currency shown throughout the flow.
2. **Set context:** enter an occasion and an item budget. Occasion is shopper-supplied context; the current ranker does not infer preferences from it.
3. **Choose reward style:** meaningful keepsake, everyday upgrade, or new experience.
4. **Explore a direction:** choose among three concepts such as a keepsake, a better commute, or a creative routine. Concepts are inspiration, not confirmed inventory or bookable experiences.
5. **Add useful detail:** answer one routine question or skip it. Exclude categories such as audio equipment when the shopper already owns them.
6. **Review up to three products:** show the native price, merchant, factual attributes, data status and a short explanation grounded in known preferences.
7. **Refine:** change budget, direction, routine or exclusions. Preserve unrelated answers and invalidate the previous selection. Changing market requires a newly confirmed budget.
8. **Select or visit:** selection creates a preview summary. For a configured real offer, the shopper can explicitly open Shopee or Lazada after server revalidation and click recording.
9. **Continue externally:** the marketplace controls its current product page, final price, delivery, vouchers, checkout and order status.
10. **Resume or delete:** resume in the same browser tab during the 30-minute window, or delete the session and its click history.

The full PRD's free-text corrections, multiple styles, “surprise me,” conversational exclusions and streamed responses are future conversation features. The current structured controls remain the fallback path when an AI integration is added.

## 4. Market and money contract

| Market           | Currency | Display   | Storage unit | Eligible listing market |
| ---------------- | -------- | --------- | ------------ | ----------------------- |
| Singapore (`SG`) | `SGD`    | `S$18.00` | SGD cents    | Singapore               |
| Malaysia (`MY`)  | `MYR`    | `RM18.00` | MYR sen      | Malaysia                |

- The server derives currency from market. An SGD budget is never compared directly with an MYR price.
- Store amounts as integer minor units; parse decimal input as digits rather than floating-point multiplication.
- The budget is **item subtotal**. Shipping, taxes, vouchers, payment fees and marketplace-specific promotions are not included unless an authoritative future quote explicitly supplies them.
- The technical input range is 100–1,000,000 minor units in either currency. This is input validation, not spending guidance.
- Market changes clear the selection, recompute eligible results and require a new budget. Never silently reinterpret S$150 as RM150 or invent an exchange rate.
- Existing session payloads without a market are normalized to SG for compatibility; new sessions store an explicit market.
- MY fixtures use independently specified fictional MYR prices. They are not converted Singapore prices and do not imply cross-border availability.
- A future converted-price view would need a rate source, timestamp, rounding policy and clear estimate label. It would not establish shipping eligibility or the final payable total.

## 5. Three choices and marketplace offers

A **product** is one recommendation choice. An **offer** is a marketplace destination for that product. Three listings of the same product must not become three different choices. Operators must group verified equivalent listings under the same product identity; automated cross-marketplace entity matching is not part of this foundation.

Eligibility precedes ranking: active product, matching market/currency, available status, valid native price within the item cap, allowed category, and selected direction. Current ranking favors routine attributes, then lower price and stable IDs, while preferring category diversity. Affiliate commission is not a ranking signal.

Every product card must distinguish catalog evidence from recommendation explanation. A URL alone does not verify product identity, price or stock. Real listing records require an operator/provider source, a verification timestamp, and an expiry. Stale or changed facts must stop the handoff rather than be presented as current.

Each offer has its own native `priceMinor` and required `merchant`; different sellers can have different prices. A curated product's displayed price, merchant and observation timestamp come from its cheapest currently eligible offer, and each visit action uses that offer's own price and seller. The observation window may be at most 24 hours; this is a local freshness rule, not a guarantee of live stock or price. The marketplace remains authoritative after handoff.

The configuration boundary is `src/server/marketplace-listings.json`, initially an empty array. When valid curated listings are configured, discovery uses that catalog instead of mixing real offers with fictional fixtures. A market with insufficient configured products shows fewer choices; it does not borrow another currency's inventory or fill gaps with demo products.

Each configured offer identifies:

| Field                     | Purpose                                                                    |
| ------------------------- | -------------------------------------------------------------------------- |
| `id`                      | Stable offer identity belonging to one product                             |
| `provider`                | `shopee` or `lazada`                                                       |
| `market`, `currency`      | Must match the product and session                                         |
| `merchant`                | Verified seller for this specific marketplace offer                        |
| `priceMinor`              | This offer's observed item price, independently checked against the budget |
| `url`                     | Server-owned HTTPS product destination on an approved provider host        |
| `affiliate`               | Whether the destination is an approved affiliate referral                  |
| `verifiedAt`, `expiresAt` | When the offer facts were checked and when they must be checked again      |

No fabricated affiliate ID, inferred commission, arbitrary browser-supplied redirect, or unsupported marketplace search result is treated as a verified offer. Use only links and attribution fields supplied through the approved provider workflow. Do not append guessed tracking parameters to make an ordinary link appear affiliated.

The current validator accepts canonical Shopee/Lazada product-page URLs on the matching country host. Search pages, short links and redirect domains are deliberately unsupported until a separate verification/resolution adapter exists. Do not remove or rewrite a provider's affiliate parameters to force a link through validation. Curated products do not accept demo `imageKey` artwork; authorized merchant imagery is a future ingestion field.

### Configure a real listing

The following is a **shape example, not a verified product**. Replace every placeholder, check the actual product/variant and price, and use recent ISO timestamps with expiry no more than 24 hours after the observation. The placeholder URL/times intentionally do not pass validation. Set `affiliate: true` only for a verified approved affiliate destination.

```json
[
  {
    "id": "<stable-product-id>",
    "title": "<verified product title>",
    "description": "<verified factual description>",
    "merchant": "<verified seller name>",
    "category": "drinkware",
    "directions": ["commute"],
    "attributes": ["practical"],
    "priceMinor": 2800,
    "currency": "MYR",
    "market": "MY",
    "source": "curated",
    "active": true,
    "availability": "in_stock",
    "offers": [
      {
        "id": "<stable-offer-id>",
        "provider": "shopee",
        "merchant": "<verified seller for this offer>",
        "market": "MY",
        "currency": "MYR",
        "priceMinor": 2800,
        "url": "https://shopee.com.my/product/<shop-id>/<item-id>",
        "affiliate": false,
        "verifiedAt": "<observed-at ISO timestamp>",
        "expiresAt": "<expiry ISO timestamp>"
      }
    ]
  }
]
```

Save completed records in `src/server/marketplace-listings.json` and run `npm run catalog:validate`, then `npm run check`. Validation checks structure and policy; the operator must still verify the underlying facts and link ownership. Rebuild after catalog edits because this file is bundled with the app.

Shopee documents offer discovery, short links and conversion reports in its [SG affiliate API overview](https://help.shopee.sg/portal/10/article/191702-API-Access), and SubIDs in its [SG link-generation guide](https://help.shopee.sg/portal/10/article/191696-Affiliate-Link-Generation) and [MY affiliate-link guide](https://help.shopee.com.my/portal/10/article/205840-How-to-Share-Product-Links-and-Create-Affiliate-Links). Lazada describes provider-managed tracking/reporting and conditional technical integration in its [MY affiliate terms](https://pages.lazada.com.my/wow/i/my/corp/affiliate-terms?hybrid=1). These sources establish integration directions, not proof that this account has access to any particular endpoint or program.

## 6. Click tracking and attribution

The foundation records a **validated outbound click** when an authenticated session explicitly requests a current offer. It does not claim that the browser finished navigating, a purchase occurred, an affiliate commission was earned, or a parcel was dispatched.

| Event or outcome     | Meaning                                                               | Current status                               |
| -------------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| Recommendation shown | A shopper was presented a result set                                  | UI behavior; no durable impression analytics |
| Product selected     | Server revalidated the selected product                               | Implemented session state                    |
| Outbound click       | Server accepted an explicit visit request for a current offer         | Implemented session event                    |
| Affiliate conversion | Provider reported an attributable transaction                         | Not integrated                               |
| Validated commission | Provider reconciled eligibility, cancellation/refund and payout rules | Not integrated                               |
| Delivery status      | Authorized order/logistics source reported fulfillment                | Not integrated                               |

Click flow:

1. Client sends session version, product ID, offer ID and a random event ID to the same-origin POST endpoint.
2. Server verifies session ownership, expiry, current recommendation membership and rank 1–3.
3. Server reloads catalog facts and checks price, stock, native market/currency, offer freshness and destination policy.
4. Repository atomically records the event with the expected session version. Reusing the same event ID for the same action is idempotent; conflicting reuse is rejected.
5. Response returns the updated session, event and validated destination. The browser navigates only after this explicit action succeeds.

The event captures `eventId`, `productId`, `offerId`, provider, market, currency, price snapshot, recommendation rank/version, creation time and affiliate flag. It does not include occasion text, bearer tokens, IP addresses or payment details.

Events share the session's fixed 30-minute access window and deletion behavior. Each session allows at most 50 recorded clicks, bounded further by the session mutation limit. Owner-scoped reporting returns only that session's events/counts. This is a working attribution foundation, not a long-term analytics warehouse or a purchase dashboard.

Before adding persistent affiliate analytics, define separate retention and access policies, an opaque correlation-ID strategy, provider-specific attribution semantics, deduplication keys, and reconciliation for cancellations/refunds. Keep “reported” and “validated” conversion states distinct. Provider-reported sales must never be synthesized from click counts.

## 7. Implemented architecture

```mermaid
flowchart LR
  L[Landing and local preview] --> D[Shared eligibility and ranking]
  U[Guided discovery] -->|Same-origin JSON and HttpOnly cookie| A[Next.js route handlers]
  A --> V[Schema and origin validation]
  V --> S[Session service]
  S --> D
  S --> C[Catalog reader]
  C --> F[Fictional SG and MY fixtures]
  C --> K[Validated curated listings when configured]
  S --> R[Session repository with atomic version checks]
  R --> M[(Local memory)]
  R --> DB[(Cloudflare D1)]
  S --> T[Offer validation and click recording]
  T -->|Validated destination after explicit click| P[Shopee or Lazada]
```

The application uses Next.js App Router, React, TypeScript and Zod. OpenNext packages the Next.js build for Cloudflare Workers. The landing preview uses the same recommendation domain without creating a discovery session. `/discover` uses the server-owned session API. The application requires its API runtime and is not a static export.

| Boundary    | Owner files                                                                | Responsibility                                                              |
| ----------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| UI          | `src/components/`, `src/app/page.tsx`                                      | Market/budget controls, choices, product cards, errors, explicit navigation |
| Domain      | `src/domain/contracts.ts`, `discovery.ts`, `marketplace.ts`                | Contracts, money, hard filters, ranking and offer rules                     |
| Catalog     | `src/server/catalog.ts`, `curated-catalog.ts`, `marketplace-listings.json` | Fixture/curated selection and validated source data                         |
| Application | `src/server/sessions.ts`                                                   | Ownership, stages, selection and click state transitions                    |
| Persistence | `session-repository.ts`, `d1-session-repository.ts`, `session-service.ts`  | Memory or D1, capacity, expiry and compare-and-swap writes                  |
| HTTP        | `src/app/api/`, `src/server/http.ts`                                       | Bounded JSON, schemas, cookies, same-origin checks and no-store responses   |
| Deployment  | `wrangler.jsonc`, `open-next.config.ts`, `cloudflare/migrations/`          | Worker configuration, assets and D1 schema                                  |

## 8. State and data model

The guided state machine is `reward_style → direction → routine → recommendations → selected`. Updating a parent answer clears dependent answers. Refinement or market changes invalidate selection; unrelated constraints remain intact. Clicking an offer records a visit event and does not transition to a paid/order state.

| Entity         | Key fields and rules                                                                                                                                              |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preferences    | occasion, market, maxMinor, rewardStyle, direction, routine, exclusions                                                                                           |
| Product        | immutable ID, title, description, merchant, category, directions, attributes, native price/currency/market, active/availability, optional image key/source/offers |
| Recommendation | Product facts plus checkedAt, evidence tags and grounded rationale                                                                                                |
| Session        | ID, version, stage, preferences, recommendations, selectedProductId, expiresAt, mode and outbound click events                                                    |
| Stored session | Session payload, SHA-256 owner-token hash, version and expiry                                                                                                     |
| Outbound click | Opaque event ID, product/offer identity, rank/version, price/currency/market snapshot, provider and time                                                          |

D1 stores session state as JSON in `reward_sessions`; currency and click fields fit the existing payload. This extension does not require a new D1 table. The PostgreSQL migration under `db/migrations/` remains an unapplied proposal for the larger commerce system.

The service never trusts IDs, prices, rank, provider or a destination supplied by the browser as authoritative facts. It resolves them from the owned session and server catalog. Session versions prevent stale updates across Worker instances.

## 9. HTTP API

All session responses are uncached. Mutations require the app's own `Origin`, valid JSON and a scoped session cookie where applicable. The body cap is 16 KB. Errors use `{ "error": { "code": "...", "message": "..." } }`.

| Method | Implemented route                       | Request or response                                                                                                                    |
| ------ | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/health`                           | Mode (`demo` or `curated`), SG/MY markets, session click tracking, unconnected conversions, persistence and disabled AI/payment status |
| POST   | `/api/v1/reward-sessions`               | `{ occasion, maxMinor, market }`; returns session and cookie; omitted market defaults to SG                                            |
| GET    | `/api/v1/reward-sessions/:id`           | Owned current session                                                                                                                  |
| PATCH  | `/api/v1/reward-sessions/:id`           | `{ version, preferences }`; a market update requires maxMinor                                                                          |
| POST   | `/api/v1/reward-sessions/:id/selection` | `{ version, productId }`; revalidates and selects                                                                                      |
| POST   | `/api/v1/reward-sessions/:id/clicks`    | `{ version, productId, offerId, eventId }`; returns `{ session, destination, event }`                                                  |
| GET    | `/api/v1/reward-sessions/:id/clicks`    | `{ events, counts: { total, shopee, lazada }, expiresAt }`, owner-scoped                                                               |
| DELETE | `/api/v1/reward-sessions/:id`           | Deletes session/click payload and clears cookie                                                                                        |

Future endpoints may cover conversation messages, catalog ingestion, provider conversion callbacks/report synchronization, consented analytics, carts, quotes, checkout and authorized order status. None of these future routes should be inferred from the current click endpoint.

## 10. Privacy, security and failure recovery

Anonymous sessions use a random ID and a separate random 256-bit bearer token. Only its SHA-256 hash is stored. The cookie is HttpOnly and SameSite=Strict, with Secure enabled in production; the browser tab retains only the session ID. A new session replaces the browser's active cookie. Cross-tab edits are version checked.

Access expires after 30 minutes. Explicit deletion removes an active session immediately. Expired rows are physically purged when another session is created; there is no scheduled purge, so expired inaccessible data can remain stored until then. Clicks have the same behavior. A shared 1,000-active-session cap and 200-version limit bound the demo; shared network rate limiting remains future work.

URLs are checked server-side for HTTPS and the approved marketplace host/path. The API accepts offer IDs rather than arbitrary redirect URLs. Credential-bearing URLs and mismatched markets are rejected. Provider credentials, if added, belong in server-side secrets; never in catalog JSON, client bundles or affiliate SubIDs. No shopper occasion or session bearer token should be sent to marketplaces.

| Condition                                      | Required behavior                                                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Fewer than three eligible products             | Show only eligible matches and offer a specific refinement                                                                    |
| Market changed without a new budget            | Reject the update; ask for a native-currency budget                                                                           |
| Price, availability or offer freshness changed | Reject the stale action; refresh choices before continuing                                                                    |
| Empty/invalid marketplace configuration        | Empty configuration uses fixtures; invalid records fail validation/build rather than silently falling back or inventing links |
| Wrong owner or expired/deleted session         | Return unavailable-session status; allow a new discovery                                                                      |
| Stale concurrent edit                          | Return conflict; reload the current state                                                                                     |
| Repeated click event ID                        | Deduplicate the same action; reject conflicting reuse                                                                         |
| Tracking write fails                           | Preserve the current view and show retry; do not claim the visit was recorded                                                 |
| Provider reporting unavailable                 | Leave conversion status unknown; retain no fabricated purchase result                                                         |

Keyboard access, visible focus, labelled fields, readable errors and reduced-motion behavior remain interface requirements. Do not request salary, employer, bank details or financial account access for an occasion-led discovery.

## 11. Measurement and release acceptance

The referral MVP's proposed primary metric is **qualified recommendation-to-handoff rate**: sessions with at least one accepted outbound click divided by sessions shown an eligible recommendation. Computing this across visitors requires the future consent/retention-aware aggregate analytics layer; current session counts alone are not a population KPI.

Supporting measures include fewer-than-three result frequency, refinement-to-selection, native-market constraint adherence, stale-offer rejection, click deduplication, user-rated usefulness, catalog freshness and API latency/error rate. Affiliate conversion rate is a separate provider-reconciled metric. The original checkout-conversion KPI remains relevant only if owned checkout is implemented.

Release acceptance covers:

- SG budgets return only eligible SGD listings; MY budgets return only eligible MYR listings.
- Amount parsing preserves cents/sen exactly; unsupported markets and inconsistent currency pairs fail validation.
- Market changes require budget confirmation and clear stale selections; old SG sessions remain compatible.
- No result exceeds the item cap, violates an exclusion, duplicates an identity, or is padded to reach three.
- Fixture products never acquire real purchase links; invalid/expired curated offers cannot be opened.
- A click references one of the current three choices and a server-approved matching offer.
- Wrong-owner, stale-version, foreign-origin and arbitrary-destination requests are rejected.
- Concurrent updates have one winner; replaying an event cannot inflate click counts.
- Session deletion removes click access; expiry and limits remain enforced.
- Affiliate disclosure is visible before navigation; no click is described as an order, delivery or commission.

Automated tests verify contracts and state changes. Human review must also assess recommendation usefulness, evidence-backed explanations, catalog identity/variant matching and accessibility. Performance or conversion targets from the original PRD are goals to calibrate in a pilot, not measured claims about this build.

## 12. Delivery sequence and open dependencies

1. **Foundation — this extension:** native currencies, explicit market/budget behavior, curated-offer boundary, session click tracking and updated specification.
2. **Verified catalog pilot:** supply approved SG/MY product records and affiliate links, verify identities/variants and freshness windows, confirm permitted media and destination rules, review the real offer flow, then deploy.
3. **Provider integration:** obtain authorized API/feed/report access; ingest offer updates; add signed or authenticated conversion reporting with deduplication and reconciliation. Define persistent analytics retention before storing it.
4. **Conversation:** add a server-only Responses API adapter with narrow read-only tools, bounded calls, strict validation, evidence-constrained rationale and a deterministic fallback. Evaluate free-text exclusions and conflicting preferences with synthetic cases and human review.
5. **Later commerce:** decide whether RewardDis needs its own cart/checkout at all. If approved, add variants, authoritative shipping/tax quotes, explicit confirmation, idempotent checkout, verified payment webhooks and order reconciliation.

Still needed for a real referral launch: catalog owner, approved links/accounts per provider and country, allowed categories, freshness and support policy, analytics retention, attribution/report access and a controlled pilot cohort. Price/stock watches, cross-border comparisons, delivery tracking and persistent personalization are separate future decisions.

## 13. Run, test and deploy

Validation on 30 November 2026: all **29 tests** pass; TypeScript and the Cloudflare/OpenNext build pass. Local Cloudflare smoke checks pass separately for SG and MY, including native-currency recommendations, D1 session lifecycle, click-report ownership and deletion. A browser walkthrough verified MYR budget entry and three MYR choices; the 390px landing capture was visually checked. Live affiliate-provider attribution has not been exercised, and this extension has not been redeployed.

Use Node.js 22+ (24 recommended) and npm. Local development needs no API keys or database.

```sh
npm ci
npm run dev
# http://localhost:3000 — landing and preview
# http://localhost:3000/discover — guided flow
npm run check                    # TypeScript, automated tests, Next.js build
npm start                        # Serve the built Next.js app locally
```

For the actual Cloudflare runtime:

```sh
npm run cf:typegen
npm run db:migrate:local
npm run preview:cloudflare -- --port 8787
# In another terminal:
npm run test:deployment -- http://127.0.0.1:8787
npm run test:deployment -- http://127.0.0.1:8787 MY
```

Publishing is a separate action. Review the changed catalog and configuration before deploying:

```sh
npx wrangler login               # If not already signed in
npm run db:migrate:remote
npm run deploy:cloudflare
npm run test:deployment -- https://rewarddis.timothylee-lyy.workers.dev
```

See [Cloudflare deployment notes](docs/CLOUDFLARE.md) for the existing Worker/database, rollback and historical verification. OpenNext preserves the Next.js application; D1 keeps active sessions shared across Worker instances. The `.env.example` file distinguishes active settings from future adapter placeholders.

## 14. Project map and references

```text
src/app/                    Pages, styles and API routes
src/components/             Landing preview and guided discovery UI
src/domain/                 Money, contracts, eligibility and offer rules
src/server/                 Catalogs, sessions, repositories and HTTP validation
tests/                      Domain, session, tracking and HTTP regression checks
cloudflare/migrations/      D1 schema used by the Worker
db/migrations/              Proposed PostgreSQL commerce schema, not applied
scripts/                    Repeatable deployment verification
docs/                       Scope, architecture, design and deployment records
```

- [Original full PRD and target architecture](PRD-and-Architecture.md)
- [Current delivery scope and backlog](docs/PRD.md)
- [Implementation architecture and API contract](docs/ARCHITECTURE.md)
- [Visual direction and assets](docs/DESIGN-REFINEMENT.md)
- [Landing page plan](docs/LANDING-PLAN.md) and [validation record](docs/LANDING-REVIEW.md)
- [Cloudflare operating instructions](docs/CLOUDFLARE.md)
