# RewardDis home: finance reference direction

Date: 29 November 2026. Status: proposed design direction; no UI changes applied.

## Recommended direction

**A thoughtful gift counter with a clear budget and one obvious next step.**

Use finance interfaces for their information hierarchy: a concise promise, a prominent money amount, a focused task area, and supporting information with less visual weight. Retain RewardDis's existing cream surfaces, forest-green ink, Newsreader headings, Instrument Sans controls, and tactile product illustrations.

This builds on the existing [visual direction](DESIGN-REFINEMENT.md). The current home already pairs an illustrated introduction with a working occasion-and-budget form. The useful refinement is to strengthen that hierarchy and shorten the mobile path to the form.

## References inspected

These are captured examples returned by Mobbin, not verification of the products' current live sites. Observations below come from the returned screen previews. Adaptations are proposals for RewardDis.

| Reference | Visible pattern | RewardDis adaptation |
| --- | --- | --- |
| [Monarch — marketing homepage](https://mobbin.com/sites/sections/24964640-6293-40e9-994e-591814a32ec5?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Centered promise, explanatory copy, a single coral CTA, and a large desktop/mobile product preview beneath it. | State the reward-discovery promise in one headline. Make the actual form the primary action and use the existing object illustrations to show what discovery leads to. Keep the CTA beside the inputs. |
| [Expensify — web home](https://mobbin.com/screens/2c05f9d6-1cd2-48b2-b87c-c657b44f1356?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Warm pale panels separate a greeting and tasks from spending and recent activity. Green actions stand out within quiet surfaces. | Give the current discovery step one dominant panel. Keep occasion, budget, and progress visible as compact context. Use green for the main action and selected choices. |
| [Revolut — web home](https://mobbin.com/screens/3352d4ce-18db-4c4b-97c5-29ffb99d1caa?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Account amount anchors the upper left of a large primary panel; related cards occupy a narrower secondary column. Transaction amounts align consistently. | Make the editable item budget easy to scan, with an explicit S$ prefix and tabular figures. Give the form or current choice more space than supporting illustration. Preserve a clear distinction between a spending limit and an account balance. |
| [Jeton — marketing hero](https://mobbin.com/sites/sections/091299d9-899c-4a1b-9759-4892aadd2a99?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Short left-aligned headline and CTA beside one dominant phone, with a sculptural full-bleed background. | Borrow the decisive copy-to-object relationship. Use RewardDis's existing notebook, pouch, and bottle as one restrained still life on cream. Keep text and inputs on plain surfaces. |

Monarch and Expensify are the primary references. Revolut supplies the money hierarchy; Jeton supplies a secondary composition cue. Search also returned unrelated products and non-home screens; those are excluded from this direction.

## Proposed first view

Desktop, approximately 1200–1440px wide:

1. Compact header: RewardDis wordmark and “Discovery demo”.
2. Two-column main area, with slightly more width allocated to the task panel.
3. Left: concise headline, one short supporting paragraph, and the existing object still life.
4. Right: step label, form heading, occasion input, prominent budget input, budget scope note, and one full-width primary button.
5. Quiet demo disclosure immediately below the action.

Suggested copy:

| Element | Copy |
| --- | --- |
| Headline | Find a reward that fits you |
| Supporting text | Start with an occasion and an item budget. Explore a few possibilities chosen around you. |
| Form heading | Start with your occasion |
| Occasion label | Your occasion |
| Budget label | Maximum item budget |
| Currency | S$ |
| Budget help | Delivery and tax are not included. |
| Primary action | Find my reward |
| Reassurance | You can change your budget as you explore. |
| Disclosure | Demo collection · No purchases |

At narrow widths, use this reading order: header → headline and short introduction → working form → product illustration and caption. The large illustration should follow the first action. Keep labels visible, controls full width, and the budget note adjacent to the budget field.

## Visual specification

- Background: existing `--paper` (#f7f5ee); task panel: `--surface` (#fffefb).
- Headings: existing forest `--ink` (#233d33); primary action: `--accent` (#31594a).
- Typography: Newsreader for the short headline; Instrument Sans for labels, helper text, and actions. Use tabular figures for currency.
- Spacing: 4px increments, 24–32px task-panel padding, and a 32–48px desktop column gap. Let the form determine the vertical space it needs.
- Shape: existing 16px panel radius and 8px control radius; thin borders with restrained or absent shadows.
- Money hierarchy: budget amount visually stronger than helper text, with a persistent currency prefix and clear “Maximum item budget” label. Do not present it as money held by the app.
- Imagery: retain local product assets and their demo caption. Keep saturated colour concentrated in the objects.
- Interaction: preserve 48px primary controls, visible keyboard focus, inline validation, busy states, and reduced-motion support.

## Application to existing components

| Existing area | Proposed refinement |
| --- | --- |
| `Discovery` introduction | Shorten supporting text; allow the form to precede the still life on mobile. |
| Occasion form | Strengthen the budget input's type hierarchy and keep scope/help text nearby. |
| `BudgetTag` | Keep a consistent money summary across the later steps; use the same currency treatment as the initial input. |
| Journey progress | Keep the existing five-step model and a compact current-step label. |
| `RewardStillLife` | Reuse the three objects as a supporting composition; reduce its prominence on mobile. |
| Recommendations | Preserve the maximum of three matches and the existing image, title, price, and reason hierarchy. |

The references do not justify adding account balances, financial charts, payment controls, trial promotions, social-proof figures, or a chat input. Those would imply capabilities or claims outside the current reward-discovery demo.

## Review criteria for a future implementation

- At 390px wide, users encounter the occasion and budget form before the large illustration; no horizontal overflow.
- At 1280px wide, headline, budget, and primary action have clear visual priority without competing panels.
- The budget is always identified as an item-price limit, with delivery/tax scope adjacent.
- Keyboard users can complete the form and distinguish focused, selected, busy, and error states.
- Existing discovery, budget refinement, exclusions, selection, and session-resume behaviour still work.

This brief is based on visual reference inspection and local source inspection. It has not been validated through a new rendered mockup or user study.
