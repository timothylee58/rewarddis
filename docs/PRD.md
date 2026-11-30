# RewardDis: delivery scope

The [README product and technical specification](../README.md) records the user-approved SG/MY marketplace extension of 30 November 2026. The [original PRD](../PRD-and-Architecture.md) remains the full historical vision. Its SGD-only, no-marketplace-aggregation and owned-checkout assumptions are intentionally revised for this referral-first release.

This extension is local code work. The existing Cloudflare deployment record does not establish that these changes have been published.

## Current usable slice

For an occasion-led shopper in Singapore or Malaysia, turn a native-currency item budget into up to three eligible products. Keep the shopper in control of direction, exclusions, selection and external navigation. The foundation uses structured choices and deterministic ranking without an AI provider.

1. Select Singapore/SGD or Malaysia/MYR and enter an occasion and item budget.
2. Choose a reward style and one of three inspiration directions.
3. Answer one useful routine question or skip it.
4. View up to three eligible choices; explain when fewer fit.
5. Refine budget, market or exclusions; preserve unrelated constraints and clear selection. Market changes require a new confirmed budget.
6. Select after server revalidation, or explicitly open an available, configured Shopee/Lazada offer.
7. Record a validated outbound click without treating it as a purchase or earned commission.
8. Resume within the same tab and 30-minute session window, inspect session click counts, or delete the session.

Budget means **item subtotal**, stored as integer SGD cents or MYR sen. The technical input range is 100–1,000,000 minor units in either currency. This is not spending advice. Shipping, tax, vouchers and fees require future authoritative quoting. No FX conversion or cross-border availability is implied.

## Acceptance and implementation boundaries

| Requirement                                          | Foundation behavior                                                                                 | Evidence to maintain                      |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Landing and entry                                    | Interactive fixture preview at `/`; guided flow at `/discover`                                      | UI review and deployment smoke check      |
| Native markets and currencies                        | SG→SGD, MY→MYR; explicit market and budget reconfirmation                                           | Currency/domain/session tests             |
| Three styles and directions                          | Structured choices; concepts distinguished from real inventory                                      | Discovery screen                          |
| Hard filters                                         | Budget, market, currency, stock, active state, direction and exclusions                             | Domain tests                              |
| No padded or duplicate choices                       | At most three distinct products; equivalent offers grouped by curated product identity              | Domain tests and catalog review           |
| Grounded facts and rationale                         | Server facts and evidence templates; no model-supplied commerce facts                               | Domain module and human review            |
| Refinement                                           | Preserves unrelated constraints; invalidates selection                                              | Session tests                             |
| Selection and handoff revalidation                   | Rejects changed prices/stock, stale recommendations and invalid offers                              | Session/tracking tests                    |
| Marketplace configuration                            | Validated curated listing file; empty by default; curated catalog replaces fixtures when configured | Configuration validation tests            |
| Click tracking                                       | Owned, same-origin POST; idempotent event IDs; bounded session events                               | Tracking/API tests                        |
| Persistence                                          | Local memory and shared Cloudflare D1; atomic version checks                                        | Repository and deployment tests           |
| Session privacy                                      | Fixed 30-minute access, token hashes, owner-scoped counts and explicit deletion                     | Session/API tests                         |
| Live provider feeds and affiliate conversions        | Not connected                                                                                       | Approved access and adapter work required |
| AI conversation and streaming                        | Not connected                                                                                       | Future adapter and evaluation work        |
| Owned cart/payment, price watches, delivery tracking | Not implemented                                                                                     | Separate scope and integration decisions  |

Default merchants, titles, prices and availability are fictional. Marketplace links are not attached to fictional products. Real curated records need verified product/variant identities, native prices, permitted links, provenance and freshness windows. A link alone is not proof of price or inventory. Generated illustrations remain demo artwork.

Offers carry individual prices and seller names, and expire within at most 24 hours of manual observation. Product cards use the cheapest eligible offer’s price, seller and observation time together; each handoff rechecks its own offer price. Only matching-country canonical product URLs are supported, not marketplace search pages or affiliate short-link domains. `npm run catalog:validate` checks configuration structure; it cannot verify the underlying seller facts or affiliate ownership.

## Tracking scope

Current “tracking” means a server-accepted request to visit a configured offer belonging to one of the session's current recommendations. The event retains product/offer identity, provider, native price/market/currency snapshot, rank, recommendation version, time and affiliate flag. It does not prove navigation completion, order placement, delivery or commission.

Events are kept in the session payload, have the same 30-minute access expiry, and disappear with session deletion. Expired rows are physically purged on the next session creation; there is no scheduled purge. At most 50 click events are accepted per session, subject to the 200-version mutation limit. Persistent campaign analytics and provider conversion reports need a separate retention and authorization design.

## Delivery sequence

1. **Foundation:** native currencies, curated catalog boundary, explicit external actions, session click reporting and tests.
2. **Real catalog pilot:** obtain approved provider links, verify SG/MY listings and equivalents, define category/freshness/support policies, review real data, and deploy deliberately.
3. **Provider attribution:** implement only approved offer/report interfaces; deduplicate events; distinguish reported, validated, cancelled and refunded conversions; establish consent and retention for aggregate analytics.
4. **Conversation:** add a server-only Responses API adapter with bounded read-only tools, strict schemas and evidence-constrained rationale. Keep deterministic choices as fallback. Evaluate free-text exclusions, contradictions and prompt injection before enabling.
5. **Optional commerce:** revisit the original owned-checkout plan only if merchant/PSP agreements justify it; add verified quotes, explicit confirmation, durable idempotency, signed webhooks and reconciliation.
6. **Pilot:** accessibility and recommendation review, shared abuse controls, privacy review, load tests, measured latency/cost and user-rated usefulness. The app makes no measured conversion or quality claim.

Open dependencies include catalog ownership, provider/affiliate access by country, permitted launch categories, source freshness, long-term tracking retention and support. Exchange-rate display, cross-border comparisons, recurring price monitoring, delivery tracking and persistent personalization are outside this approved foundation.
