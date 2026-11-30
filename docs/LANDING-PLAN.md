Kind: software — a personal reward finder, with a fictional demo collection.
Deal: collage hero; approved cream/forest brand; Instrument Sans + Newsreader; nav-centre; footer-statement; close-type; space; solid buttons; existing rewarddis wordmark; word-highlight moment. Cream paper and green ink retain the approved gift-counter world.

The raw palette/type deal returned teal-on-paper and Funnel; the existing approved brand takes precedence. The raw nav-mega/initial deal is reduced to centred anchor navigation and the existing wordmark because the page has only two content destinations. Marquee-row has no useful content or state to communicate and conflicts with the approved prohibition on purposeless loops; the statement-only redeal returned word-highlight. No shader, decorative loop or new effect is needed for this shopping subject.

1. Hero: introduce the reward finder; a real catalog result rendered in HTML with notebook artwork and the budget tag. Collage composition, one screen at every size. Kind: UI.
2. Collection: demonstrate budget filtering with the existing recommendation function; one full-width app frame with three responsive result cards. One screen. Kind: interactive UI.
3. Journey: explain occasion, budget and preferences; word-highlight statement beside the watercolour artwork. One screen. Kind: type with object.
4. Close: enter the discovery flow; answer the two practical demo questions and link back to page sections. One screen. Kind: type.

Product: RewardDis helps people find a small reward for an occasion within an SGD item budget.
Character: thoughtful, tactile, direct.
World: a gift counter, warm paper, useful everyday objects.
Moments: the orange notebook in the hero; a budget preview whose choices actually change.
Signature: the item-budget tag.

Voice: product as hero (register 11); direct second person for choices, RewardDis as the subject for matching; short factual sentences; no jokes, invented proof, slogans or claims of live inventory.

Fact sheet:
- What: guided discovery with an occasion, budget, reward style, direction, routine and exclusions.
- For: a person choosing a reward for themselves.
- Mechanism: eligibility filters run before ranking; up to three results.
- Numbers: fixture item prices from src/server/catalog.ts; three-result cap from src/domain/discovery.ts; 30-minute session from the server service.
- Scope: Singapore, SGD. No account needed.
- Limit: fictional catalog, no checkout, no payment, no live merchant inventory or AI.
- Primary action: Find my reward → /discover.
- No supplied customers, testimonials, company address or canonical domain; none invented.

Motion: one hero entrance establishes reading order; hover and press acknowledge actions; word-highlight follows the three decisions in the journey, with readable text at rest and a reduced-motion fallback. No timed loops.

Implementation: preserve the existing Next.js server/API runtime; the new landing lives at / and the existing Discovery component at /discover. A static export would remove required session API routes, so verification targets the local server. The live preview is local UI state only and uses the same domain matching function, without creating a session.
