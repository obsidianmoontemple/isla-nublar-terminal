# isla-nublar-terminal

A retro terminal-driven browser park-management simulation.

## v8.8 — System Stabilization

Open `index.html` through a static web server (GitHub Pages already provides one). No build step, API key, backend or third-party JavaScript libraries are required.

- One authoritative balance (starts at 250 amber and 500 DNA).
- Mining click coordinates account for display scaling; upgraded rigs reduce missed-click penalties, increase session time and payloads, and improve rare-node chances. Thermal flushing restores up to 40% stability with a five-second cooldown. Leaving the mining screen ends the session.
- Lab upgrades cost 150 amber and 200 DNA per level, through level 3. Trait splicing uses DNA; hybrid registration requires an unlocked base species and the displayed costs. The 50-species vault is separate from generated hybrids.
- Paddocks are zone-specific and automatically named; transfers and optic telemetry stay synchronized. Basic mixed-diet warnings are informational.
- Fence boosts cost 10 amber and raise simulated zone voltage by 10,000 V, capped at 60,000 V; balancing resets voltages to baseline.
- Progress saves automatically to browser local storage after game changes. Operations includes Save, Export, and validated Import controls. A save belongs to its browser/origin; use export/import for backups and device transfer.

## Testing

Run `node tests/regression.cjs` (Node 18+). The suite uses an isolated DOM/canvas fixture and verifies initialization, resource transactions, registered controls, mining, lab progression, hybrid registration, transfers, simulated voltage, saving/restoring, and invalid save rejection. It does not replace browser layout and accessibility testing.

## Scope

This update preserves the existing species-based simulation; unlocking a genome still registers a specimen directly. Individual animal life cycles, incubation, distinct hybrid visuals, functional trait abilities, full emergency and containment simulation, and cross-device cloud saves remain future development. The old `js/genetics.js` and `js/security.js` are retained for reference but no longer loaded by the page.
