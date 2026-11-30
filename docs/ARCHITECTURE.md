# RewardDis implementation architecture

The [README](../README.md) is the consolidated product and technical specification for the approved SG/MY referral extension. The [original architecture](../PRD-and-Architecture.md#8-technical-architecture) preserves the broader future AI/owned-commerce design. This document describes the local implementation; deployment history is recorded separately in [CLOUDFLARE.md](CLOUDFLARE.md).

## Runtime and boundaries

One Next.js App Router application contains the React interface and Node.js-compatible API. OpenNext packages the build for Cloudflare Workers, with D1 as shared session storage. Local Next.js development uses an in-memory repository without credentials. The app is not a static export.

The homepage explains the product and runs an interactive fictional catalog preview without a server session. `/discover` creates an owned discovery session. Plain document links between the two routes keep the landing-only design runtime and styles out of discovery.

```mermaid
flowchart LR
  UI[React discovery] -->|Same-origin JSON and HttpOnly cookie| API[Next.js route handlers]
  API --> V[Schema and origin validation]
  V --> S[Versioned session service]
  S --> D[Native-market eligibility and ranking]
  D --> C[Catalog reader]
  C --> F[SG and MY fixtures]
  C --> K[Validated curated listings when configured]
  S --> T[Offer validation and click events]
  S --> R[SessionRepository]
  R --> DB[(Cloudflare D1)]
  R --> M[(Local memory)]
  T -->|Explicit validated handoff| P[Shopee or Lazada]
```

| Boundary        | Files                                                                                | Responsibility                                                                       |
| --------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Client          | `src/components/discovery.tsx`, `discovery-parts.tsx`, `reward-card.tsx`             | Market/budget, structured choices, errors, selection, explicit marketplace visits    |
| Landing         | `src/app/page.tsx`, `src/components/landing-preview.tsx`, `public/landing.css`       | Product introduction, local fixture filtering, entry to `/discover`                  |
| HTTP            | `src/app/api/`, `src/server/http.ts`                                                 | Schemas, 16 KB body cap, same-origin mutations, scoped cookie and no-store responses |
| Application     | `src/server/sessions.ts`                                                             | Ownership, versions, expiry, invalidation, selection and click revalidation          |
| Domain          | `src/domain/contracts.ts`, `discovery.ts`, `marketplace.ts`                          | Exact money, market mapping, hard filters, three-result cap and offer rules          |
| Catalog         | `src/server/catalog.ts`, `curated-catalog.ts`, `marketplace-listings.json`           | Fixture or validated curated records; empty live configuration by default            |
| Persistence     | `src/server/session-repository.ts`, `d1-session-repository.ts`, `session-service.ts` | Memory for local use; shared atomic D1 writes on Workers                             |
| Deployment      | `wrangler.jsonc`, `open-next.config.ts`, `cloudflare/migrations/`                    | Worker, static assets and deployed D1 session schema                                 |
| Future database | `db/migrations/001_foundation.sql`                                                   | Unapplied PostgreSQL commerce proposal                                               |

## Market, catalog and recommendation contract

The shopper selects `SG` or `MY`; the server derives `SGD` or `MYR`. Money uses integer minor units. Currency formatting is separate from arithmetic. An SGD cap cannot filter an MYR listing. Updating market requires an explicit new `maxMinor`, clears selection and recomputes eligible products. Older session payloads without market are treated as SG.

Demo SG and MY fixtures have independent fictional native prices and shared artwork keys. When curated listings are configured, the discovery reader uses only those records; it does not fill a real catalog's gaps with demo items. The landing preview remains illustrative.

Hard filters run before ranking: matching market/currency, active/in-stock status, valid price within the cap, category exclusions and direction. Ranking currently prefers a matching routine attribute, then lower price and stable ID, with category diversity and a maximum of three products. Affiliate commission is not an input. Operators group equivalent marketplace listings under a single product ID; an automated entity-matching service is not implemented.

Product facts originate in server records. Rationale is a separate template tied to preference and catalog evidence. `checkedAt` on a recommendation is not a substitute for provider/curator freshness evidence. Curated offers carry `verifiedAt` and `expiresAt`, and must be revalidated before handoff.

Each offer has its own `priceMinor` and required `merchant`; a curated recommendation exposes the cheapest eligible offer’s price, seller and observation timestamp together. The displayed seller cannot come from a different offer than the displayed price. The schema bounds observation-to-expiry at 24 hours. These are manual-observation windows, not live provider checks. `npm run catalog:validate` validates the bundled JSON configuration; canonical product URLs are supported, while short links/search pages and demo artwork keys on curated products are rejected.

## Session and storage semantics

The state machine is `reward_style → direction → routine → recommendations → selected`. Changing an earlier answer clears its dependent answers. Budget, market or exclusion edits invalidate selection. A click event does not create a cart, payment or order state.

Sessions use random IDs and separate random 256-bit bearer tokens. Only a SHA-256 hash is stored. The raw token is in an HttpOnly, SameSite=Strict cookie, Secure in production; the tab stores the session ID. One active browser cookie means starting another session replaces access to the previous one. Versions protect concurrent edits across tabs and Workers.

Session access expires after a fixed 30 minutes. Explicit deletion removes the active session and its click payload. Expired rows are physically removed when a new session is created; there is no scheduled cleanup, so inaccessible expired data may remain until then. Raw conversation transcripts are not collected.

Repository mutations compare owner hash, current version and expiry atomically. Concurrent updates with the same version have one winner. An in-flight update cannot revive a deleted session. D1 creation batches expiry cleanup and capacity-limited insertion in one transaction. The shared active-session cap is 1,000 and the session mutation limit is 200 versions.

`reward_sessions` stores ID, owner-token hash, version, expiry and JSON payload. New market fields and click events fit that existing payload, so no new D1 schema is required for this extension. The PostgreSQL commerce migration remains separate and unapplied.

## Marketplace handoff and click recording

The client submits an offer ID; it never supplies an authoritative destination URL. The server checks ownership and expected version, verifies that the product belongs to the current maximum-three recommendation set, reloads catalog facts, and validates native price/currency/market, stock and offer freshness. Only validated HTTPS provider product destinations are accepted; arbitrary hosts and credential-bearing URLs are rejected.

A successful POST atomically appends an event, increments the session version, and returns `{ session, destination, event }`. The browser navigates after success. Replaying the same event ID/action is idempotent; conflicting reuse is rejected. The session permits up to 50 click events and returns owner-scoped events/counts.

Events retain an opaque event ID, product and offer IDs, provider, market, currency, price snapshot, rank, recommendation version, timestamp and affiliate flag. They contain no bearer token, shopper occasion, IP address or payment detail. The existing session retention/deletion rules cover them. Session-local counts are not durable campaign analytics.

An accepted click proves the server validated a visit request. It does not prove arrival, purchase, paid status, delivery or commission. Provider-confirmed conversion reporting is a later integration, and must distinguish reported versus validated outcomes and reconcile cancellations/refunds.

## Implemented API

Errors use `{ "error": { "code": "...", "message": "..." } }`. Session responses have `Cache-Control: no-store`.

| Method | Route                                   | Request / behavior                                                                                                                     |
| ------ | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/health`                           | Mode (`demo` or `curated`), SG/MY markets, session click tracking, unconnected conversions, persistence and disabled AI/payment status |
| POST   | `/api/v1/reward-sessions`               | `{ occasion, maxMinor, market }`; missing market defaults to SG; creates session/cookie                                                |
| GET    | `/api/v1/reward-sessions/:id`           | Owned state, including current recommendations and click events                                                                        |
| PATCH  | `/api/v1/reward-sessions/:id`           | `{ version, preferences }`; a market update requires `maxMinor`                                                                        |
| POST   | `/api/v1/reward-sessions/:id/selection` | `{ version, productId }`; revalidates and selects                                                                                      |
| POST   | `/api/v1/reward-sessions/:id/clicks`    | `{ version, productId, offerId, eventId }`; validates, records and returns destination                                                 |
| GET    | `/api/v1/reward-sessions/:id/clicks`    | `{ events, counts: { total, shopee, lazada }, expiresAt }`, owner-scoped                                                               |
| DELETE | `/api/v1/reward-sessions/:id`           | Deletes state/click payload and clears cookie                                                                                          |

Mutations require a matching app `Origin`; POST/PATCH require JSON. Invalid inputs return 400, wrong-owner/expired sessions 404, stale versions or changed products/offers 409, oversized requests 413, unsupported content types 415, session/click limits 429 and capacity exhaustion 503. These bounds are not a replacement for shared network rate limiting.

## Future adapters and evaluation

- **Provider catalog:** obtain approved Shopee/Lazada access, ingest verified identities/variants and native prices, maintain source timestamps, permitted URLs and bounded freshness. Do not treat a public URL as live stock evidence.
- **Affiliate reports:** integrate authorized provider reports or callbacks, use opaque correlation IDs, verify provenance, deduplicate and reconcile. Define longer retention and staff access before persistent aggregate analytics.
- **AI:** add a server-only Responses adapter with compact application-managed state, bounded read-only tools, strict schemas and evidence-constrained rationale. Reapply hard constraints and preserve deterministic fallback. No provider/model SDK is connected today.
- **Commerce:** the original cart/quote/hosted-checkout plan is optional future scope. It requires merchant/PSP contracts, authoritative totals, explicit confirmation, idempotency, signed webhooks and reconciliation.
- **Operations:** add shared abuse controls, scheduled cleanup, catalog freshness alerts and measured latency/cost. Use human review for recommendation fit, identity matching, accessibility and factual grounding alongside automated contracts/concurrency tests.

Price/stock subscriptions, delivery tracking, cross-border estimates, persistent personalization and live purchase attribution are not implemented. The local foundation makes no production availability, conversion or latency claim. Existing live deployment checks are historical evidence in [CLOUDFLARE.md](CLOUDFLARE.md), not proof that later local changes are already deployed.
