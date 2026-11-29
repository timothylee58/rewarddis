# Journey D — Discover My Reward
## Product requirements and technical architecture

**Status:** MVP proposal  
**Market and currency:** Singapore, SGD (S$) && Malaysia, MYR (RM)  
**Primary scenario:** “I just got my first paycheck and want to treat myself to something under S$150, but I don’t know what.”  
**Audience:** Product, design, engineering, data, merchandising, trust and safety

---

## 1. Executive summary

Discover My Reward helps a shopper move from an occasion and a budget to a considered, purchasable choice. It should feel like a thoughtful shopping conversation, not a generic chatbot or a search box with prose. It asks what kind of reward sounds appealing, proposes three distinct directions, learns from the shopper’s reaction and routine, then presents three relevant products from the live catalog. The shopper can refine, select, and proceed to checkout.

The OpenAI model interprets natural language, asks useful follow-up questions, selects among approved backend tools, and explains why verified results fit. It does **not** supply product names, prices, stock, shipping promises, discounts, or payment outcomes from memory. The catalog, pricing, inventory, cart, and payment systems remain authoritative. Every product card is rendered from server-returned product data; model-authored rationale is attached separately and constrained to evidence supplied by the catalog and shopper.

### Product hypothesis

For shoppers who know why they want a reward but not what to buy, guided discovery will increase qualified product engagement and checkout starts versus conventional category browsing, while preserving trust through transparent fit explanations and verified commerce data.

---

## 2. Goals, non-goals, and success

### Goals

1. Convert an occasion plus a budget into three distinct, useful discovery directions.
2. Understand enough context to avoid obvious mismatches (for example, recommending headphones after the user says they already own good ones).
3. Recommend exactly three in-stock, catalog-backed products that satisfy hard constraints, when three exist.
4. Explain product fit in plain language, grounded in user-stated preferences and catalog attributes.
5. Support natural-language refinement and maintain constraints throughout the session.
6. Make price, availability, and checkout status accurate at the point they are shown or acted on.
7. Measure discovery quality, trust, and commerce outcomes without collecting unnecessary personal data.

### Non-goals for MVP

- Open-web product search, marketplace aggregation, or recommendations outside the merchant’s catalog.
- Autonomous purchasing, payment capture, or order placement by the model.
- Financial advice, credit recommendations, paycheck analysis, or assumptions about the user’s financial situation.
- Persistent cross-session personalization by default.
- Voice, image-based shopping, group shopping, loyalty gamification, or supplier advertising optimization.
- Guaranteeing a user will like a product or that an experience is available at a particular future date unless the provider’s live system confirms it.

### North-star and guardrail KPIs

**North-star:** qualified discovery-to-checkout rate — sessions that reach a valid checkout intent after viewing at least one eligible recommendation, divided by sessions that receive recommendations.

**Supporting:** first-response-to-direction selection rate; recommendation card click-through; refinement-to-selection rate; add-to-cart rate; checkout start and completion rate; median turns to a confident selection; user-rated usefulness; percentage of sessions with three eligible recommendations; catalog freshness at render; tool error rate; p50/p95 response latency; cost per completed discovery session.

**Guardrails:** zero model-originated price/stock/checkout facts; zero orders without explicit shopper confirmation; hard budget violation rate = 0 for product subtotal; product mismatch/return rate; complaint and correction rate; recommendation diversity; abandonment after clarification; sensitive-data collection rate; payment failure and duplicate-order rate.

Initial targets should be calibrated in a controlled pilot. Suggested launch gates: 100% of displayed product facts sourced from current backend records; 0 purchases without confirmation; ≥95% of recommendation sets satisfy explicit constraints; ≥90% successful tool orchestration; p95 user-visible response under 6 seconds for recommendation turns, excluding external checkout redirects.

---

## 3. Users and jobs to be done

### Primary persona: Occasion-led explorer

A shopper has a meaningful occasion, a bounded budget, and no product in mind. They want inspiration without feeling pressured or overwhelmed. They may use conversational shorthand and will correct assumptions.

**Job:** “Help me find a reward that feels right for this moment and fits my real life.”

### Secondary persona: Practical upgrader

A shopper has selected a direction (such as improving a commute) but needs help finding a useful item that does not duplicate what they own.

**Job:** “Ask only what you need, then narrow the options to things I can actually use.”

### User needs

- Keep the budget visible and unambiguous (item subtotal vs total including delivery/tax).
- See a small set of meaningfully different products, not near-duplicates.
- Understand why each option was chosen and what trade-offs it has.
- Correct, skip, or change answers without restarting.
- Know when facts may have changed and verify them before checkout.
- Stay in control of the purchase.

---

## 4. Scope and journey

### MVP journey

1. **Start:** Shopper shares occasion and budget. Example: first paycheck, under S$150.
2. **Clarify reward style:** Assistant offers three selectable options: meaningful keepsake, everyday upgrade, or new experience. Shopper may choose multiple, say “surprise me,” or describe another direction.
3. **Explore directions:** Assistant proposes three directions framed as possibilities, e.g. a personalized keepsake, a commute improvement, or a creative workshop. These are inspiration concepts, not represented as purchasable inventory.
4. **React and adapt:** Shopper says “A better commute sounds good, but I already have decent headphones.” The assistant acknowledges the exclusion and does not recommend headphones or equivalent audio products unless the user later reopens that category.
5. **Learn routine:** Ask one high-value question at a time, such as commute mode, duration, friction point, or preference for practical vs enjoyable. Allow skip and free text. Do not interrogate or infer sensitive traits.
6. **Recommend:** Search the live catalog and show three eligible products (or explain that fewer than three fit). Each card shows verified title, image, merchant, current price, availability, delivery/experience conditions if known, and a short fit rationale tied to known preferences.
7. **Refine:** Shopper can request cheaper, smaller, more personal, less clutter, different color, etc. Hard constraints remain enforced. Re-run ranking and verify displayed data.
8. **Select:** Shopper picks a product/variant. Backend revalidates price and stock and creates/updates cart. The assistant summarizes the exact item, variant, quantity, item subtotal, delivery/tax treatment, and any relevant conditions.
9. **Checkout:** Shopper explicitly chooses to continue. Checkout service creates a hosted checkout/payment session; user completes payment with the provider. The assistant reports success only from a verified order/payment webhook or authoritative order read.

### Experience principles

- Warm, concise, and specific; do not over-celebrate or apply emotional pressure.
- Ask a maximum of one main question per turn; combine only closely related optional choices.
- Keep three-option sets genuinely distinct and explain the choice in one sentence each.
- Preserve user corrections as hard exclusions when unambiguous; allow user to undo them.
- Do not repeat information the shopper already gave.
- Offer “skip,” “show me options,” “change budget,” and “start over” controls.
- Make product cards structured UI components, not model-generated markdown pretending to be catalog data.

---

## 5. Functional requirements

### Discovery and state

- Capture occasion, maximum budget, currency, budget interpretation, reward preference, selected direction, routine context, positive preferences, hard exclusions, and selected product/variant.
- Default “under S$150” to product subtotal ≤ S$150, and state that shipping/tax may affect the final total. Offer “S$150 all-in” as a clear alternative before checkout.
- Extract candidate values from user text, but validate and confirm ambiguous/contradictory constraints.
- Maintain a compact, versioned session state independent of model context.
- Support edits to prior answers; invalidate and refresh affected recommendations.

### Recommendation

- Filter by market, active listing, available inventory/booking, budget, product eligibility, and user exclusions before ranking.
- Return no more than three primary results for the MVP. Do not pad with ineligible or fictional products. If only one or two qualify, say so and offer to widen a user-approved constraint.
- Explain each result using an evidence bundle: relevant catalog attributes plus the shopper’s stated need. Avoid unsupported claims.
- Display a “checked at” timestamp or equivalent freshness treatment for volatile price/stock where appropriate.
- Never let sponsored placement override hard constraints; label any sponsored result distinctly if introduced later.

### Commerce

- Product selection must reference a server-issued product and variant ID, never a name-only model output.
- Revalidate catalog, price, inventory, selected variant, shipping region, and checkout eligibility when adding to cart and immediately before checkout.
- Require explicit user action to create checkout and explicit provider confirmation for payment/order success.
- Idempotently handle repeated add-to-cart, checkout, and payment webhook requests.
- Show clear recovery paths for unavailable stock, price changes, payment cancellation, and provider errors.

### Accessibility and localization

- Keyboard-operable choices, screen-reader labels, focus management, sufficient contrast, and reduced-motion support.
- English (Singapore) and SGD in MVP; design currency/locale fields for later expansion.
- Avoid idioms that make the reward options difficult to understand.

---

## 6. Nonfunctional requirements

- **Correctness:** 100% of displayed product facts originate from authorized catalog/commerce reads. Monetary values use integer minor units (SGD cents) and explicit currency.
- **Availability:** target 99.9% monthly availability for chat and catalog orchestration, excluding external provider outages.
- **Latency:** stream conversational text where possible; recommendation turn target p95 ≤6s, with progress feedback during catalog retrieval. Checkout provider latency is separately reported.
- **Scalability:** stateless API workers; horizontally scalable orchestration; asynchronous webhook/event handling; catalog search sized for expected peak traffic with headroom.
- **Resilience:** bounded tool-call loop, retries only for safe/idempotent operations, circuit breakers, graceful non-AI search fallback.
- **Security:** least privilege, secrets in managed secret storage, encryption in transit and at rest, tenant isolation, abuse controls, rate limits, audit trails for commerce mutations.
- **Privacy:** collect only data needed for this journey; clear retention/deletion policy; no payment card data in chat or model context.
- **Maintainability:** versioned prompts, tool schemas, ranking weights, catalog contract, and database migrations; feature flags for model/provider changes.

---

## 7. Guardrails and fact provenance

| Information/action | Authority | Model role | Required control |
|---|---|---|---|
| Occasion, preferences, routine | Shopper | Parse, ask to clarify, summarize | Store only relevant structured fields; user can correct |
| Product inspiration directions | Model, constrained by journey | Generate choices | Label as ideas; no implied availability or price |
| Product identity/description/image | Catalog | Explain fit | Render from catalog result IDs and fields |
| Price, promotions, tax, delivery | Pricing/commerce service | Explain returned quote | Fetch at display/checkout; do not infer or calculate from prose |
| Inventory/experience availability | Inventory or provider system | Explain status | Verify freshness; recheck before cart/booking |
| Ranking | Deterministic service plus optional model features | Suggest preferences/fit rationale | Hard filters first; record ranking inputs and version |
| Cart contents | Cart service | Summarize | Server-owned cart ID/items; validate mutation |
| Payment/order status | Payment/order provider and webhook | Communicate status | Do not claim completion until authoritative confirmation |
| Model reasoning | OpenAI response, not commerce truth | Generate user-facing rationale | Do not expose hidden chain-of-thought; provide concise rationale based on evidence |

**Hard rules:** The model cannot directly call payment capture, issue refunds, create an order, or modify prices. For MVP it may request a cart operation only after the user selects a displayed item; the backend independently validates it. Checkout creation requires an explicit user action in the UI. The model may not expand budget, remove exclusions, or treat an inspiration direction as consent to buy.

---

## 8. Technical architecture

### System diagram

```mermaid
flowchart LR
  U[Shopper Web or App] -->|HTTPS, session token| API[Backend API / BFF]
  API --> AUTH[Identity and Consent]
  API --> ORCH[Journey Orchestrator]
  ORCH --> STATE[(Session and Event Store)]
  ORCH -->|Responses API: input, instructions, tools| OAI[OpenAI Responses API]
  OAI -->|function call proposal| ORCH
  ORCH --> POLICY[Tool Policy and Schema Validator]
  POLICY --> SEARCH[Catalog Search and Ranking]
  POLICY --> PRICE[Pricing and Promotion Service]
  POLICY --> INV[Inventory / Experience Availability]
  POLICY --> CART[Cart Service]
  CART --> CHECKOUT[Checkout Adapter]
  CHECKOUT --> PSP[Payment Service Provider]
  PSP -->|signed webhook| WEBHOOK[Webhook Handler]
  WEBHOOK --> ORDER[(Order Service / DB)]
  SEARCH --> CAT[(Product Catalog)]
  SEARCH --> IDX[(Search Index)]
  ORCH --> OBS[Logs, Metrics, Traces, Evaluations]
  API --> OBS
  WEBHOOK --> OBS
```

### Recommended MVP stack

A practical default, subject to the existing company platform:

- **Client:** responsive web app (React/Next.js or existing storefront), structured product cards and choice chips, server-sent events for streamed chat.
- **API/BFF:** TypeScript with Node.js (Fastify/NestJS/Next server routes) or the organization’s standard backend. Keep OpenAI calls server-side.
- **Primary store:** PostgreSQL for sessions, messages metadata, catalog mirror, cart references, orders, and audit events.
- **Search:** PostgreSQL full-text plus structured filters initially; add a dedicated search engine when catalog scale/quality requires it. Embeddings are optional for synonym/semantic retrieval, never a substitute for hard filters.
- **Queue/webhooks:** managed queue for payment/catalog events and retries.
- **Cache:** short-lived cache for public catalog lookups; never let a stale cache bypass final price/stock revalidation.
- **OpenAI:** Responses API with function tools; model choice configured per environment and evaluated against quality, latency, and cost. Pin the selected model/version where supported; do not hard-code assumptions about model availability.
- **Payments:** merchant’s existing PSP or a hosted checkout provider that supports the merchant’s Singapore entity, payment methods, tax, refunds, and webhook verification. Keep provider details behind an adapter.
- **Observability:** OpenTelemetry-compatible traces, metrics/log aggregation, error reporting, and an evaluation dataset. Redact sensitive fields before logs.

### Request orchestration

1. Client submits `message`, `session_id`, and idempotency key to backend. Authenticate/authorize and load session state.
2. Backend applies deterministic parsing for explicit budget/currency, updates state candidates, and assembles a bounded context summary plus recent turns.
3. Backend calls `POST /v1/responses` with developer instructions, user input, the supported function tools, and strict JSON schemas where applicable. Stream user-visible text, but do not stream tool arguments as though they were factual output.
4. If the model requests a tool, orchestration validates tool name, JSON schema, user/session authorization, policy, and state prerequisites. Execute only an allowlisted backend handler.
5. Return tool result as function-call output to a subsequent Responses API call; continue until a user-facing message is produced or a small call/turn budget is reached. Tool outputs are data, not instructions.
6. Before returning a product response, backend joins model-authored rationale to server-returned product IDs and drops any unknown IDs. Client renders verified product fields from response payload.
7. Save state changes, user-visible message, tool audit metadata, model/response IDs, latency, and token usage subject to retention policy.

Use either application-managed history (recommended for portability and independent retention control) or OpenAI conversation state. Do not mix `conversation` and `previous_response_id` in one Responses request. Even when using OpenAI-managed conversation state, maintain the authoritative commerce/session state in the application database. Re-send developer instructions as required on each turn; do not assume they carry over when chaining via `previous_response_id`. Responses supports function tools, explicit tool loops, and structured outputs; validate every call in application code because schema adherence does not replace authorization or business validation. [Responses API](https://platform.openai.com/docs/api-reference/responses), [Function calling guide](https://platform.openai.com/docs/guides/function-calling), [Conversation state guide](https://platform.openai.com/docs/guides/conversation-state), [Structured Outputs guide](https://platform.openai.com/docs/guides/structured-outputs).

### Suggested model-facing tools

Keep tools narrow, typed, and read-only unless the user has taken an explicit action:

- `get_journey_state()` — returns allowed, non-sensitive state summary.
- `search_catalog({query, category, max_price_minor, currency, exclusions, attributes, limit})` — search only; backend additionally applies market, active listing, stock/availability and budget filters.
- `get_product_details({product_ids})` — returns catalog facts and timestamps.
- `quote_cart({cart_id})` — returns authoritative item, shipping/tax, total and quote expiry.

User-triggered backend endpoints, not autonomous model tools, handle `add_to_cart`, `create_checkout_session`, and `confirm` transitions. If a tool is exposed for cart mutation later, require a selected candidate ID, explicit confirmation state, idempotency key, authorization, and server-side revalidation. Never expose raw PSP credentials or card data to the model.

### Catalog search and ranking

**Candidate generation:** normalize query and synonyms; apply exact hard constraints first: market, active status, price cap, inventory/booking availability, blocked categories/brands, excluded owned items, and required attributes. Search title, taxonomy, merchant tags, and curated use-case tags. Semantic retrieval may broaden wording, but may only retrieve candidates; it cannot remove hard filters.

**Ranking (MVP):** score each eligible candidate with versioned weighted signals: stated-need fit, attribute match, occasion/style fit, diversity from other candidates, quality/completeness of catalog data, delivery/availability confidence, and optionally shopper preference feedback. Do not optimize ranking solely for conversion or margin. Apply deduplication and category/brand diversity constraints. Keep top candidates, then ask the model for a short rationale using only the candidate evidence and state. Backend rejects unsupported product IDs and checks every product against constraints again before rendering.

**Experience products:** require date/venue/location/participant constraints only when relevant and asked. If live booking inventory is unavailable, show the experience as an inquiry/waitlist or inspiration, never as immediately purchasable.

---

## 9. Session state and data model

### Session state JSON (example)

```json
{
  "journey": "discover_reward",
  "stage": "routine_discovery",
  "locale": "en-SG",
  "currency": "SGD",
  "budget": {"max_minor": 15000, "basis": "item_subtotal", "confirmed": true},
  "occasion": {"label": "first paycheck", "user_stated": true},
  "reward_types": ["everyday_upgrade"],
  "direction": "commute_improvement",
  "routine": {"commute_mode": null, "duration_minutes": null, "pain_points": []},
  "preferences": [],
  "exclusions": [{"concept": "headphones", "reason": "already owns good headphones", "source": "user", "hard": true}],
  "recommendation_set_id": null,
  "selected_product_id": null,
  "selected_variant_id": null,
  "cart_id": null,
  "consent": {"personalization": false}
}
```

### Core relational schema (illustrative)

- `users(id, auth_subject, created_at, locale, deletion_requested_at)` — keep identity separate from conversational content.
- `sessions(id, user_id nullable, anonymous_session_hash nullable, journey, stage, state_json, state_version, created_at, updated_at, expires_at, openai_response_id nullable, prompt_version)`.
- `messages(id, session_id, role, content_redacted, created_at, model_response_id nullable, safety_status)` — retain only as needed; consider storing an abstracted transcript or no full transcript.
- `recommendation_sets(id, session_id, query_hash, constraints_json, ranker_version, catalog_snapshot_at, created_at)`.
- `recommendation_items(id, set_id, product_id, variant_id nullable, rank, score_components_json, rationale_evidence_json)`.
- `products(id, merchant_id, external_sku, title, description, category, attributes_json, image_url, active, updated_at)`.
- `offers(id, product_id, variant_id nullable, currency, price_minor, compare_at_minor nullable, valid_from, valid_to, source_version)`.
- `inventory_snapshots(id, product_id, variant_id nullable, market, status, quantity_bucket nullable, checked_at, source_version)` — avoid exposing precise stock counts unless appropriate.
- `carts(id, user_id/session_id, status, currency, version, expires_at)` and `cart_items(id, cart_id, product_id, variant_id, quantity, quoted_price_minor)`.
- `checkout_sessions(id, cart_id, provider, provider_session_id, idempotency_key, status, expires_at)`.
- `orders(id, user_id nullable, checkout_session_id, provider_order_id, currency, total_minor, status, created_at)`.
- `events(id, session_id, event_type, event_payload_minimized, occurred_at, trace_id)` — analytics-safe and retention-controlled.

Use foreign keys and immutable IDs; store money as integer minor units; record source and freshness for volatile facts. Do not put full payment credentials, authentication tokens, or unnecessary sensitive data in these tables.

---

## 10. API surface (illustrative)

All endpoints require TLS, authentication or a scoped anonymous session token, CSRF protection where applicable, rate limits, request validation, and a request/idempotency ID.

- `POST /v1/reward-sessions` → create a session; accepts locale, optional occasion/budget.
- `GET /v1/reward-sessions/{id}` → return sanitized state, stage, and current recommendations.
- `POST /v1/reward-sessions/{id}/messages` → accept user message; returns streamed events or final message, structured choices, recommendations, and state version.
- `PATCH /v1/reward-sessions/{id}/preferences` → update/delete a preference, exclusion, budget, or direction; triggers recommendation invalidation when necessary.
- `POST /v1/carts` or `POST /v1/carts/{id}/items` → add a selected, verified recommendation and variant; server rechecks price and inventory.
- `GET /v1/carts/{id}/quote` → retrieve current item subtotal, shipping/tax estimate, total, and expiry.
- `POST /v1/checkout-sessions` → create provider-hosted checkout from a confirmed cart, with idempotency key.
- `POST /v1/webhooks/{provider}` → verify signature, deduplicate event, update order/payment state.
- `GET /v1/orders/{id}` → return authorized order status.
- `DELETE /v1/reward-sessions/{id}` → delete or anonymize session data according to policy.

Example message response envelope:

```json
{
  "message": {"text": "These three fit your commute and avoid audio gear.", "message_id": "msg_..."},
  "choices": [],
  "recommendations": [
    {"recommendation_id": "rec_...", "product_id": "sku_...", "title": "Server supplied title", "price_minor": 6900, "currency": "SGD", "availability": "in_stock", "checked_at": "2026-10-24T...Z", "fit_rationale": "Model-generated from supplied evidence", "evidence_tags": ["compact", "commute_use"]}
  ],
  "state": {"stage": "recommendations"},
  "state_version": 4
}
```

The server, not the model, fills `title`, `price_minor`, `currency`, `availability`, image, product/variant IDs, and checkout state. Validate `state_version` to prevent stale concurrent edits.

---

## 11. Checkout and payment

Use a hosted payment page/checkout session so card entry is handled by a PCI-compliant provider. Exact provider depends on the merchant’s existing acquiring relationship and supported Singapore methods. The app sends only cart ID, amount/currency from the server quote, allowed payment options, return URLs, and idempotency key. The provider response is not itself proof of payment: verify signed webhooks, deduplicate event IDs, reconcile status with provider API when uncertain, and update order status server-side.

Before redirect, show item/variant, quantity, verified price, delivery/tax treatment, and total or explicit estimate. If a quote expires or changes, stop and ask the user to accept the revised total. Handle abandoned/cancelled checkout without claiming failure as an order where state is unknown. Use an order state machine such as `draft → pending_payment → paid | payment_failed | cancelled → fulfilled/refunded`; enforce legal transitions and audit them.

---

## 12. Privacy and security

- Avoid asking for salary amount, employer, bank, account balance, or other paycheck details; the occasion alone is sufficient.
- Tell the user what is stored and why. Keep anonymous discovery possible where business requirements allow.
- Define retention periods for raw transcripts, state, evaluation samples, and commerce records separately. Support deletion/export requests; keep legally required order records under their own policy.
- Send only the minimum relevant state and recent conversation to OpenAI. Avoid names, precise location, and account identifiers unless necessary. Use opaque identifiers.
- Review OpenAI API data handling, retention, and applicable organizational settings before launch; do not assume API data defaults meet the merchant’s policy. [OpenAI API data controls](https://platform.openai.com/docs/guides/your-data).
- Keep API keys on the server, scoped by environment and rotated. Never expose them in browser code or logs.
- Treat user messages, product descriptions, reviews, and tool outputs as untrusted data; defend against prompt injection and catalog text attempting to alter tool policy.
- Validate tool arguments against strict schemas and business rules. Allowlist tool names, scope calls to the current session, enforce ownership, and cap calls/turns.
- Apply content moderation/abuse handling appropriate to the product, with a safe handoff or neutral redirect for requests unrelated to shopping or seeking financial advice.
- Redact personal data from traces; restrict staff access; audit access to session and order data.
- Secure payment webhooks with provider signature verification, replay protection, and idempotent processing.

---

## 13. Observability and evaluation

### Operational signals

Trace each turn across API, model response, tool calls, catalog search, price/inventory check, cart, and checkout. Record request IDs and OpenAI response IDs; never log secrets or full payment data. Metrics include time to first token, full-turn latency, model and tool error rates, tokens/cost, catalog result count, stale-fact rejection, retries, checkout conversion, webhook lag, and duplicate idempotency events.

### Quality evaluation

Create a versioned test set from consented/synthetic scenarios, including:

- “under S$150” interpreted with correct currency and cap;
- users who already own an item, including synonyms and indirect exclusions;
- conflicting constraints and budget changes;
- no results / fewer than three eligible results;
- stale or unavailable product after recommendation;
- experience requiring date/location not yet known;
- prompt injection in user text or catalog descriptions;
- price change at cart or checkout;
- ambiguous payment completion/webhook delay;
- user says “buy it” without selecting a specific product/variant or confirming final total.

Score: constraint adherence, catalog grounding, evidence-backed rationale, question usefulness, diversity, tone, refusal/handoff appropriateness, and correct commerce state. Run regression evaluations on prompt, model, tool schema, catalog, or ranker changes. Pair automated checks (IDs, prices, budget, stock snapshots, state transitions) with human review of sampled conversations. A model judge may assist but cannot be the only release gate.

---

## 14. Failure modes and recovery

| Failure | User experience | System response |
|---|---|---|
| OpenAI timeout/rate limit | Brief apology; keep current state; offer retry or browse categories | Bounded retry with jitter for safe request; fallback deterministic search/choice UI |
| Tool arguments malformed or unauthorized | Ask a normal clarification or present safe fallback | Reject call; schema/policy log; never execute partial args |
| Catalog returns <3 candidates | Explain only available matches; offer to relax a specific constraint | Do not invent or pad; let user choose which constraint to change |
| Price/stock changed | Clearly show updated fact and ask whether to continue | Requote/revalidate; invalidate stale cards; require acceptance if total changes |
| Catalog unavailable | Offer retry or save discovery state | Circuit breaker; no fabricated product cards |
| Experience inventory unavailable | Label as not currently bookable; offer alternative or notify option only if implemented | Do not imply date/seat availability |
| Checkout provider unavailable | Preserve cart and retry later | Do not create duplicate checkout/order; idempotency and status reconciliation |
| Webhook delayed/uncertain | “Payment status is still being confirmed” with order-status path | Mark pending; reconcile provider; never report paid until verified |
| User changes budget/direction | Acknowledge and refresh choices | Increment state version; invalidate recommendation set |
| Model gives unsupported claim | Hide or rewrite with evidence-only template | Grounded rationale schema; post-generation validation and fallback wording |

---

## 15. Cost and latency controls

- Use the smallest model that meets conversation quality; benchmark a higher-capability model only for turns that require it. Keep model selection configurable and measure by task stage.
- Keep developer instructions stable and concise; send a compact structured state summary rather than an unbounded transcript. Consider prompt caching where eligible, after measuring.
- Use structured catalog filters and SQL/search for fact retrieval; do not ask the model to read a large catalog.
- Limit tool calls per turn and return compact, relevant candidate fields. Fetch details only for finalists.
- Stream text to improve perceived latency, while withholding unverified recommendation cards until backend validation completes.
- Cache only non-sensitive catalog data with short TTLs; always revalidate before cart/checkout.
- Track cost per successful recommendation and checkout, not only per request. Set per-session token/tool budgets, rate limits, and alert thresholds.
- Avoid parallel calls that can race on mutable state; safe read-only catalog/availability lookups may be parallelized when independent.

---

## 16. Acceptance criteria

1. Given “first paycheck, under S$150,” the assistant retains SGD and a S$150 maximum; it clarifies whether that is item-only or all-in before final checkout if needed.
2. It offers the three reward styles and three distinct directions, with controls to select, skip, or propose another idea.
3. Given “commute sounds good, but I already have decent headphones,” the state records an audio/headphone exclusion, acknowledges it, and asks one relevant routine question without recommending headphones in the next set.
4. Recommendations come from active catalog IDs, satisfy budget/availability/market filters, and are rendered using backend facts. If fewer than three qualify, the system does not fabricate extras.
5. Each fit rationale is traceable to stated user preferences and catalog evidence; no unsupported claims about materials, quality, shipping, warranties, or stock.
6. A refinement changes the relevant filters/ranking, preserves unrelated constraints, and marks the old recommendation set stale.
7. Selecting a card adds only its server-issued product/variant to cart after fresh price and inventory validation.
8. Checkout requires explicit confirmation of the selected item and current amount; no model response alone can place an order or capture payment.
9. Payment completion is reported only after verified provider confirmation; duplicate webhook delivery does not duplicate order state or fulfillment.
10. The user can leave, return within the session retention window, correct their preferences, and delete session data according to product policy.
11. Logs and analytics contain no card data, API keys, or unnecessary raw personal content; trace IDs connect a turn to its tool and commerce events.
12. Release evaluation includes the cases in Section 13 and has no hard-budget, unsupported product fact, or unauthorized purchase failures.

---

## 17. MVP roadmap

### Phase 0 — Foundation (1–2 weeks)

Confirm merchant catalog and checkout contracts; define budget semantics, market rules, privacy retention, success baselines, and catalog quality requirements. Create conversation state machine, tool schemas, threat model, synthetic evaluation set, and interaction prototype.

### Phase 1 — Guided discovery without purchase (2–3 weeks)

Build session API, chat UI, choice chips, Responses API orchestration, catalog search, hard filters, three-card recommendations, feedback/refinement, observability, and fallback paths. Use a sandbox catalog. Validate with internal dogfooding and usability sessions.

### Phase 2 — Cart and hosted checkout (2–3 weeks)

Integrate cart, fresh price/inventory checks, quote display, hosted checkout, signed webhooks, order status, idempotency, and support handoff. Run test-mode payments and failure simulations.

### Phase 3 — Controlled pilot (2–4 weeks)

Launch behind a feature flag to a limited cohort. Review recommendation grounding, budget adherence, question count, catalog freshness, trust feedback, cost and conversion. Tune ranking and prompts using versioned evaluations; rollback on guardrail regressions.

### Phase 4 — Expand deliberately

Add more categories and merchants, experience booking inventory, persistent opt-in preferences, personalization experiments, additional locales, and richer ranking only when data quality and support operations are ready.

---

## 18. Open decisions before implementation

1. Is S$150 a product-only cap, an all-in cap, or should the UI ask? This proposal defaults to product subtotal and asks before checkout.
2. Which merchant catalog, inventory feed, and experience-booking sources are authoritative, and what are their freshness SLAs?
3. Which PSP and hosted checkout are already approved for the merchant’s Singapore entity?
4. Is anonymous discovery supported, and what transcript/session retention is permitted?
5. Should recommendations include merchant/brand diversity rules or any sponsored inventory? MVP recommends no paid influence.
6. What product categories are excluded for launch (regulated, age-restricted, high-risk, or non-returnable items)?
7. What is the support path when an order or payment remains in an uncertain state?

---

## Appendix A — Example tool contract (conceptual)

```json
{
  "type": "function",
  "name": "search_catalog",
  "description": "Search the merchant catalog for products matching the shopper's stated needs. Returns verified catalog candidates; never invent products or facts.",
  "strict": true,
  "parameters": {
    "type": "object",
    "properties": {
      "query": {"type": "string"},
      "category": {"type": ["string", "null"]},
      "max_price_minor": {"type": ["integer", "null"]},
      "currency": {"type": "string", "enum": ["SGD"]},
      "exclusions": {"type": "array", "items": {"type": "string"}},
      "attributes": {"type": "array", "items": {"type": "string"}},
      "limit": {"type": "integer", "minimum": 1, "maximum": 12}
    },
    "required": ["query", "category", "max_price_minor", "currency", "exclusions", "attributes", "limit"],
    "additionalProperties": false
  }
}
```

The backend derives user/session scope and applies authoritative hard constraints regardless of the model’s arguments. This schema is illustrative; validate it against the exact Responses API and selected model supported schema before implementation.

## Appendix B — Core state machine

```text
START
  → OCCASION_BUDGET
  → REWARD_STYLE
  → DIRECTION
  → ROUTINE_DISCOVERY
  → RECOMMENDATIONS
  → REFINEMENT (repeatable)
  → PRODUCT_SELECTED
  → CART_REVALIDATED
  → CHECKOUT_PENDING
  → ORDER_CONFIRMED | PAYMENT_PENDING | CHECKOUT_CANCELLED | RECOVERY
```

Transitions are authorized by the backend. A model-generated message may suggest a transition, but only validated user input and service results commit state changes.
