# Isla Nublar Terminal — v9.0 Living Biosphere

Static browser park-management simulation. Open `index.html` through a static HTTP server or GitHub Pages; no build step or backend is required.

## v9.0 new gameplay

- Genomes and individuals are separate. The 50 original species templates remain discoverable through amber mining. The starter Brachiosaurus is an adult; other species must hatch first.
- Hatchery: six concurrent incubation slots, automatic destination reservations, a cost of 5 amber plus twice the genome's required shards in DNA (minimum 10), and 15 + required shards seconds of visible play per egg.
- Individuals have unique IDs, juvenile/adolescent/adult stages, independent health/hunger/stress/temperament and traits. One simulated day takes 30 seconds in a visible tab. Juveniles mature after three days and become adults at eight days.
- Zone-aware capacity and compatibility: jungle, reinforced security pen, savannah, volcanic ridge, wetland, aviary, lagoon and tundra. Cohabitation stress responds to predators/prey, territorial conflict, solitude and crowding. Incompatible transfers are rejected.
- Feed (3 amber), treat (8 amber), or agitate individual animals. Health has a floor of 5 in this initial release; there is no irreversible animal death.
- Gene splicing targets individuals. Regeneration, growth, camouflage and bioluminescence have basic simulated effects; venom and hybrid donor abilities remain metadata. Hybridization creates an unlocked genome rather than an instant animal.
- Original generated visual atlases: 12 representative body types, 8 environment scenes. The animal sprites glide in the surveillance view, change size by life stage, and have distinct habitat backgrounds. Closely related species share body-type art; not every one of the 50 species has a bespoke illustration. These are simulated camera images, not actual footage.
- Autosave v2 records individuals, incubation progress, resources, genomes, zone assignments and upgrades. The v8.8 local save is migrated into an independent v9.0 save, preserving its original key. v8.8 export files can be imported directly. Export backups before clearing storage or switching device.
- Time does not elapse in hidden tabs or while the terminal is closed.

## Verification

Run `node tests/regression.cjs`. The dependency-free fixture checks the game engine with mock DOM/canvas; it does not replace full interactive browser testing.

## Assets

`assets/prehistoric-atlas.png` is a 4-column × 3-row original generated sprite sheet. `assets/biome-atlas.png` is a 2-column × 4-row original generated habitat sheet. Both are shipped locally; the new camera and climate cards do not rely on external image URLs. The old security/genetics modules remain archived in the repository but are not loaded.

Game balance, incubation durations, ecological screening and care mechanics are deliberately simplified and tunable. Full articulated creature animation, breeding between individuals, mortality, detailed genetics and dynamic security incidents remain future work.
