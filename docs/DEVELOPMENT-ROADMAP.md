# Original prehistoric wildlife business simulator — development roadmap

This is a design record, not a promise that the listed systems are shipped. The live release remains controlled by reviewed pull requests.

## Gameplay vision
The player runs a wildlife enterprise from the control room, managing the business and the prehistoric residents. Design for both peaceful sanctuary play and an optional high-stress survival experience. All serious consequences are tunable. Use original park branding, artwork, character identities and audio; retain existing project paths while transitioning to an original public identity.

## v9.7.1 — Solid Reserves
- Collision envelopes derived from each original weighted 3D model, scaled by life stage.
- Land wildlife cannot pass through another body's conservative envelope, including resting specimens; swept motion checks protect interpolated camera frames.
- Real logical and rendered meadow obstacles, safe spawn/reassignment, separate routine predator/prey paddocks.
- Optional camera envelope inspection. Marine/aerial and coastal navigation still require specialized work.

## v9.8 — Containment & Crisis
- Implemented: actual land location separate from assigned paddock, open gate corridors, one active incident, manual safe drills, optional automatic wear/risk, physical response rover interception and guided return. Local save history and independent injury/mortality controls.
- Further work: specialist staff, multi-incident dispatch, quarantine, species-specific combat and recovery animations, marine/aerial containment, construction and power failures, guest and financial consequences. No player park can suffer irreversible harm from another player without explicit consent.

## v9.8.1 — Field Operations (current proposed update)
- Player-led on-foot ranger or autonomous rover. Coarse clues, terrain search sectors, direct short movement orders, visual contact/loss, animal evasion/exertion, explicit manual authorization and interruptible recovery link.
- Independent optional responder injury/fatality counters, medical withdrawal, safe drills, and persistence. Guest casualties, individual employees, liability costs, continuous between-reserve escort animation and multi-incident dispatch require later systems.

## v9.9 and beyond — Economy and executive operations
Three currencies:
- Park Credits: operating income from admissions, businesses and contracts; pays staff, utilities, maintenance, services and ordinary construction.
- Amber: earned through digs, research achievements and expeditions; funds specialist acquisitions and discovery items.
- Cash: exclusively purchased with real money; no browser-side granting. Clearly priced packs, speed-ups, genome purchases, premium decor, optional expansions and memberships. DNA remains a genetic ingredient rather than a fourth general-purpose currency.
- Never assume pricing or real-money launch dates; validate economics with a test-only environment first. Existing saves require an explicit migration/backup path.

Operations:
- Acquisition, purchasing, finance, budgets, cash flow, staff scheduling, guest admissions and satisfaction, marketing, maintenance, power and security, veterinarians, genetics, incubation, expeditions and research.
- Fictional complaints, refunds, incident reports, liability claims, settlements, insurance and reputation. Decisions have meaningful cross-department consequences.
- Simulation difficulty, stress factors and automation controls adjustable individually.

Park building:
- Expand land and subdivisions, place paddocks, roads, facilities, attractions and meaningful park decor.
- Find, earn or purchase individual decorations; show rarity and ownership clearly.
- Species-specific visible genetic variants (patterns, pigmentation, feathering, anatomy, growth), breeding and collectible pedigrees.
- Visit friends' parks, gift items, opt-in reversible sabotage with moderation and recovery boundaries.
- Build a proper inventory, ownership and server-side data model before social/commerce features.

## Platform direction (not deployed or connected yet)
The owner already uses Cloudflare and Stripe. Proposed: Cloudflare Workers and database for account authentication, persistent park saves, inventory and a server-authoritative transaction ledger; Stripe-hosted checkout with server-verified success events, idempotent fulfillment, refunds/chargeback reconciliation, and test mode before production. Keep credentials in server secret storage; no secrets, paid currency authority or payment-state trust in browser JavaScript. The existing GitHub Pages game can remain a review/development build while the backend is planned.

## Release policy
Build and test on feature branches. Preserve user saves, avoid unapproved live changes and merge only on owner instruction. Real-world publication, payments and public multiplayer need separate review and explicit activation.
