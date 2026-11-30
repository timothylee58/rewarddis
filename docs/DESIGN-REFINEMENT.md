# RewardDis visual refinement

Approved direction: **thoughtful gift counter**. Product discovery for someone with an occasion and an item budget, expressed through cream surfaces, forest-green ink, tactile object illustrations and a recurring SGD budget tag. Character: thoughtful, tactile, unhurried.

## Changes by pass

| Pass | Implemented change |
| --- | --- |
| Spacing | Consistent 4px spacing increments; 48px primary controls; aligned choice rows and product content. Removed oversized decorative gaps. |
| Colour | Cream and green retained; semantic surface, text, border, focus and error tokens centralised in `globals.css`. Rich colour belongs to product illustrations. |
| Icons | Lucide icons at 18px with 1.5px strokes replace Unicode arrows and decorative symbols. Native disclosure markers remain native controls. |
| Copy | Specific reward and budget language, sentence-case labels, shorter headings, explicit demo context. Removed the unsupported registered-trademark mark. |
| Type | Locally bundled Instrument Sans and upright Newsreader. Supporting text is at least 12px; currency uses tabular figures and an explicit S$ prefix. Fixed the mobile headline's missing space. |
| Layout | The opening view pairs the actual form with a still life made from demo items. Results give more width to product comparison. Mobile stacks the products with full-width selection buttons. |
| Details | Consistent control/card radii, budget tags, restrained selected states, visible keyboard focus and a clear selection summary. Availability details remain available in disclosures. |
| Visuals | Seven distinct generated object illustrations replace the repeated box placeholder. Local 640px WebP assets retain transparency. No external image hosts are required. |
| Motion | Only purposeful progress, disclosure and control transitions. Named properties with one easing curve; reduced-motion preferences disable transitions. |

## Reuse and provenance

- Existing React session flow, typed contracts, deterministic recommendation engine, version checks, budget and exclusion validation remain in place.
- The image-well, title and price hierarchy was informed by [Delta Components Product Card on 21st](https://21st.dev/@deltacomponents/components/product-card), retrieved through the connected 21st tool. RewardDis uses a small purpose-built `RewardCard`; no registry component, wishlist feature or animation dependency was installed.
- `ChoiceRow` and `BudgetTag` consolidate the project's repeated UI patterns.
- The 21st CLI created and refreshed `.21st/design.json` and `.21st/DESIGN.md`, including the user-approved direction. Its authenticated catalog search was unavailable locally; the connected MCP supplied search and retrieval instead. Local deterministic review works without sign-in.
- Unslop methodology by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The workflow is credited here; no reference artwork or third-party product images were copied.
- Fonts are distributed by Fontsource under their included open font licences; Lucide supplies the icon set.

## Image generation brief

Generated with the built-in image-generation tool. Requested square 1024×1024 compositions; the tool returned 1254×1254 PNGs, exported locally as 640×640 WebP with alpha. These are illustrative fictional products, not verified merchant photography.

Shared prompt:

> Create a single high-quality product object illustration for RewardDis, a thoughtful gift-discovery demo. Style: tactile editorial product photography with a softly stylized but physically believable object; subtle real material texture, restrained and warm, no glossy CGI. View from slightly above at a three-quarter angle. One object centered, fully visible with ample padding, occupying about 70% of a square composition. Soft daylight from upper left, delicate neutral contact shadow, genuinely transparent background. Recognizable at small card size. No text, lettering, numbers, logos, labels, hands, packaging, extra props, frame or watermark. A fictional generic item, not a branded real product.

| Asset | Subject added to the shared prompt |
| --- | --- |
| `notebook.webp` | A small closed orange pocket notebook with ivory page edges and an elastic closure |
| `pouch.webp` | A small forest-green canvas essentials pouch with a closed zipper |
| `bottle.webp` | A matte butter-yellow reusable bottle with a screw cap |
| `headphones.webp` | Charcoal over-ear headphones with cushioned ear cups |
| `keyring.webp` | A brass oval keyring with a terracotta tab |
| `journal.webp` | A closed moss-green cloth-bound journal with an ivory ribbon bookmark |
| `paint.webp` | An open compact six-pan watercolour box and small brush |

The original PNGs remain in the image tool's output directory. The app consumes only the WebP copies under `public/images/rewards/`.

## Verification

- TypeScript, 13 automated domain/API/session tests, and production build pass.
- Browser flow checked through reward style, direction, routine, three recommendations, selection and reload/resume.
- Budget refinement checked at S$1 (zero matches), S$18 (one match) and S$150 (three matches), with audio exclusion retained.
- Desktop 1280px and mobile 390px layouts checked. Mobile document width equals viewport width, product images load, and visible buttons/inputs/disclosure controls meet the 44px height target.
- Browser console reported no errors during these checks.
- 21st review reports informational literal-colour notices for the central CSS token definitions; these are intentional source-of-truth values, not unreviewed component colours. No automatic fixes or suppressions were used.

This is still a local demo. Live AI, durable storage and checkout remain outside this visual change.
